#!/usr/bin/env node
// ⚠ DO NOT REMOVE - W-XLS-OFFLINE (bim-compiler prompts/XLS_LOCAL_EDITOR.md §X6.3, the method of pdf/tests/witness_pdf_offline.js). READ THE LOG after every run: the §XLSOFF lines are the evidence, the exit code is not.
// ISSUE: "works with no network" is a claim about EVERY file the page loads. JUDGED: (a) right after the worker installs - BEFORE any reload, so the fetch handler has cached nothing - every file index.html loads is already in its precache;
//   (b) the SERVER IS STOPPED, the page is reloaded and still boots, opens a workbook and edits a cell (a real offline edit, history included); (c) every file answers 200 from the worker's cache. NEGATIVE CONTROL: a never-fetched file must not answer 200, else INCONCLUSIVE.
// Mutant (XLS_MUTANTS=1): a file dropped from sw.js ASSETS -> (a) FAILS. Command: env -u DBUS_SESSION_BUS_ADDRESS node xls/tests/witness_xls_offline.js
'use strict';
var path = require('path'), os = require('os'), http = require('http'), fs = require('fs'), H = require('./xls_harness.js'), FX = require('./xlsx_fixture.js');
var ROOT = path.join(__dirname, '..', '..'), say = function (s) { console.log(s); }, MUT = process.env.XLS_MUTANT || '';
var MUTANTS = { 'offline-file-missing': { kills: 'OFF', file: 'xls/sw.js', from: "'calc.js', ", to: '' } };
var PUP = null; try { PUP = require(process.env.PUPPETEER || path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); } catch (e) { /* INCONCLUSIVE below */ }
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
var html = fs.readFileSync(path.join(ROOT, 'xls/index.html'), 'utf8');
var names = Array.from(new Set((html.match(/<script[^>]*\ssrc="([^"]+)"/g) || []).map(function (s) { return /src="([^"]+)"/.exec(s)[1]; }))).filter(function (n) { return !/^https?:/.test(n); });
var socks = new Set(), srv = http.createServer(function (q, r) { var u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; var f = path.join(ROOT, u); fs.readFile(f, function (e, b) { if (e) { r.writeHead(404); r.end(); return; }
  if (MUT && u.replace(/^\//, '') === MUTANTS[MUT].file) { var t = b.toString('utf8'); if (t.indexOf(MUTANTS[MUT].from) < 0) { say('§MUTANT-BROKEN marker'); process.exit(3); } b = Buffer.from(t.replace(MUTANTS[MUT].from, MUTANTS[MUT].to)); }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
srv.on('connection', function (c) { socks.add(c); c.on('close', function () { socks.delete(c); }); });
(async function () {
  say('§XLSOFF-LOAD scripts-named-by-index.html=' + names.length + ' ' + JSON.stringify(names));
  if (!PUP || names.length < 8) { say('§XLSOFF-VERDICT INCONCLUSIVE ' + (!PUP ? 'no puppeteer' : 'file list too short (' + names.length + ')')); process.exit(2); }
  await new Promise(function (r) { srv.listen(0, r); }); var base = 'http://localhost:' + srv.address().port + '/xls/', env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS;
  var br = await PUP.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env: env }), pg = await br.newPage(), logs = []; pg.on('console', function (m) { logs.push(m.text()); }); pg.on('pageerror', function (e) { logs.push('PAGEERROR ' + e.message); });
  await pg.goto(base, { waitUntil: 'load' }); await pg.evaluate(function () { return navigator.serviceWorker.ready.then(function () { return 1; }); }); await new Promise(function (r) { setTimeout(r, 2500); });
  var pre = await pg.evaluate(async function (list) { var out = []; for (var i = 0; i < list.length; i++) { var u = new URL(list[i], location.href).href, m = await caches.match(u); if (!m) out.push(list[i]); } return out; }, names);
  say('§XLSOFF-PRECACHE missingAfterInstall=' + JSON.stringify(pre) + ' of=' + names.length);
  await pg.reload({ waitUntil: 'load' }); await new Promise(function (r) { setTimeout(r, 2000); });
  var ctl = await pg.evaluate(function () { return !!navigator.serviceWorker.controller; }); say('§XLSOFF-CONTROLLED ' + ctl);
  srv.close(); socks.forEach(function (c) { c.destroy(); }); await new Promise(function (r) { setTimeout(r, 500); });
  var get = function (f) { return pg.evaluate(async function (u) { try { return (await fetch(u)).status; } catch (e) { return 'ERR'; } }, new URL(f, base).href); };
  var ctrl = await get('../prompts/zz_never_fetched.md'), miss = []; for (var i = 0; i < names.length; i++) { var s = await get(names[i]); if (s !== 200) { miss.push(names[i]); say('§XLSOFF-FILE ' + names[i] + ' status=' + s); } } var idx = await get('./'); if (idx !== 200) miss.push('./');
  say('§XLSOFF-CONTROL status=' + ctrl + (ctrl === 200 ? ' (BLIND)' : ' (offline is seen)'));
  // (b) a real offline session: reload with the server stopped, boot, open, edit
  var booted = false, edited = null, err = null;
  try {
    logs.length = 0; await pg.reload({ waitUntil: 'load' }); await new Promise(function (r) { setTimeout(r, 1500); }); booted = logs.some(function (l) { return /§XLS-BOOT/.test(l); });
    var f = path.join(os.tmpdir(), 'xlsoff_' + process.pid + '.xlsx'); fs.writeFileSync(f, FX.big()); var inp = await pg.$('#pick'); await inp.uploadFile(f);
    await pg.waitForFunction(function () { return window.XLS && XLS.info().sheet; }, { timeout: 15000 });
    await pg.evaluate(function () { var n = document.querySelector('.g-c[data-r="3"][data-c="2"]'); var b = n.getBoundingClientRect(); window.__p = { x: b.left + 20, y: b.top + 8 }; }); var p = await pg.evaluate(function () { return window.__p; });
    await pg.mouse.click(p.x, p.y); await pg.keyboard.type('42'); await pg.keyboard.press('Enter'); await pg.waitForFunction(function () { return XLS.info().depth === 1; }, { timeout: 15000 });
    edited = await pg.evaluate(function () { return { b3: document.querySelector('.g-c[data-r="3"][data-c="2"]').textContent, hist: XLS.info().history.entries }; }); fs.unlinkSync(f);
  } catch (e) { err = String(e.message || e).slice(0, 200); }
  say('§XLSOFF-SESSION booted=' + booted + ' edited=' + JSON.stringify(edited) + (err ? ' error=' + err : ''));
  await br.close();
  var bad = !ctl || ctrl === 200, fail = pre.length || miss.length || !booted || !edited || edited.b3 !== '42' || edited.hist !== 1;
  say('§XLSOFF-VERDICT ' + (bad ? 'INCONCLUSIVE controlled=' + ctl + ' control=' + ctrl : fail ? 'FAIL precacheMissing=' + JSON.stringify(pre) + ' offline404=' + JSON.stringify(miss) + ' booted=' + booted + ' edited=' + JSON.stringify(edited) : 'PASS judged=' + names.length + ' precached=' + names.length + ' offlineEdit=ok'));
  if (!MUT && process.env.XLS_MUTANTS) { var ok = H.runMutants('XLSOFF', __filename, { 'offline-file-missing': { kills: 'VERDICT' } }); }
  process.exit(bad ? 2 : fail ? 1 : 0);
})().catch(function (e) { say('§XLSOFF-ERROR ' + (e && e.stack || e)); process.exit(1); });
