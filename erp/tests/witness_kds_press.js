#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-KDS-PRESS (bim-compiler prompts/POS_PLUGIN_LOCAL_FIRST.md §KDS-PRESS). READ THE LOG after every run: every verdict is a § line; the exit code is not the evidence.
// PROVES: erp/kitchen.js
// THE ISSUES: (PRESS) a press on Bump / Void / a line that spans the 1 s redraw is lost, because the redraw replaces the button under the finger; (TEXT) on a screen that has not joined the branch team the empty text
// promises that sent orders appear, yet an open page never sees them until it is reloaded.
// HARNESS: the guide's one-browser trial: till.html and kitchen.html in ONE headless Chromium context, no relay, static server over this checkout. Real mouse down / wait 1200 ms / up.
// Run: node erp/tests/witness_kds_press.js 2>&1 | tee /tmp/kds_press.log
'use strict';
var path = require('path'), fs = require('fs'), http = require('http');
var ROOT = path.join(__dirname, '..', '..'), J = JSON.stringify;
function reqPw() { try { return require('playwright'); } catch (e) { return require('/home/red1/bim-ootb/tests/node_modules/playwright'); } }
var MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.css': 'text/css' };
var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, V = { j: 0, f: 0 }, HOLD = 1200;
function check(key, ok, label, info) { V.j++; if (!ok) V.f++; console.log('  §KDSP_CHECK ' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' ' + label + (ok ? '' : ' got=' + J(info).slice(0, 400))); return ok; }
(async function () {
  console.log('═══ W-KDS-PRESS ═══ hold_ms=' + HOLD);
  var server = http.createServer(function (req, res) {
    var p = decodeURIComponent(new URL(req.url, 'http://x').pathname), f = path.join(ROOT, p);
    if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(function (r) { server.listen(0, '127.0.0.1', r); });
  var base = 'http://127.0.0.1:' + server.address().port + '/erp/', br, errs = [];
  try {
    br = await reqPw().chromium.launch({ headless: true, executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined, args: ['--disable-gpu'] });
    var ctx = await br.newContext({ viewport: { width: 1300, height: 900 } });
    async function open(url, ready) {
      var pg = await ctx.newPage(); pg.logs = [];
      pg.on('console', function (m) { var t = m.text(); pg.logs.push(t); if (/^§(KDS|TILL_KITCHEN)|^🔴/.test(t)) console.log('   ' + t.slice(0, 220)); });
      pg.on('pageerror', function (e) { errs.push(e.message); });
      await pg.goto(base + url, { waitUntil: 'load' }); await pg.waitForFunction(ready, null, { timeout: 240000 }); return pg;
    }
    var kReady = function () { return window.Kitchen && window.Kitchen.ready; };
    var count = function (pg) { return pg.$eval('#k-count', function (e) { return e.textContent; }); };
    var empty = function (pg) { return pg.$eval('#k-empty', function (e) { return [e.hidden, e.textContent]; }); };
    var till = await open('till.html', function () { return window.Till && window.Till.ready; });
    var kit = await open('kitchen.html', kReady);
    await till.bringToFront();
    await till.click('#u1 .u-user:has-text("GardenAdmin")'); await till.click('#u2 [data-panel="Sales"]');
    async function send(i) {
      await till.evaluate(function (i) { var T = window.Till, S = T.state(); S.ticket = { type: 'S', lines: [], sel: -1, pickup: null, old: null, orig: null, table: null }; T.persist(); T.go('sales'); T.addLine(S.prods[i], 1); }, i);
      var n = till.logs.filter(function (l) { return /^§KDS_SEND_VISIT/.test(l); }).length;
      await till.click('button[data-btn="Send Order"]');
      for (var k = 0; k < 300 && till.logs.filter(function (l) { return /^§KDS_SEND_VISIT/.test(l); }).length === n; k++) await sleep(100);
      await sleep(1500);   // the till's persist to the browser store
    }
    await send(0); await send(1);

    // TEXT: the kitchen that was open before the send
    await kit.bringToFront(); await sleep(12000);   // past one poll period (10 s)
    var before = await count(kit), et = await empty(kit);
    check('open-page-sees-nothing', before === '0 open', 'the already-open kitchen still shows 0 open 12 s after two Send Orders (the behaviour the text must describe)', before);
    check('unjoined-text-truthful', !et[0] && /has not joined the branch team/.test(et[1]) && /after you reload/.test(et[1]), 'its empty text says an order shows after a reload', et);
    await kit.reload({ waitUntil: 'load' }); await kit.waitForFunction(kReady, null, { timeout: 240000 });
    var after = await count(kit);
    check('reload-shows-orders', after === '2 open', 'after the reload the two orders are there (the text is true)', after);
    if (after !== '2 open') throw new Error('no two cards to press on');

    // the clock still ticks, and an unchanged card keeps its node
    var h = await kit.$('.kcard'), c0 = await kit.$eval('.kcard .kclock', function (e) { return e.textContent; }); await sleep(2300);
    var c1 = await kit.$eval('.kcard .kclock', function (e) { return e.textContent; }), alive = await h.evaluate(function (e) { return e.isConnected; });
    check('clock-advances', c0 !== c1, 'the elapsed clock still advances: ' + c0 + ' -> ' + c1, [c0, c1]);
    check('card-node-kept', alive, 'the card node survives 2.3 s of redraws', alive);

    async function heldPress(sel) {
      var el = await kit.$(sel), b = await el.boundingBox();
      await kit.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      var d0 = await kit.evaluate(function () { return window.Kitchen.state().draws; });
      await kit.mouse.down(); await sleep(HOLD);
      var d1 = await kit.evaluate(function () { return window.Kitchen.state().draws; });
      await kit.mouse.up(); await sleep(2500);
      return d1 - d0;
    }
    var bumps = function () { return kit.logs.filter(function (l) { return /^§KDS_BUMP till=/.test(l); }); };
    var refs = await kit.$$eval('.kcard', function (c) { return c.map(function (x) { return x.getAttribute('data-ref'); }); });
    var card = function (r) { return '.kcard[data-ref="' + r + '"]'; };
    var n = await heldPress(card(refs[0]) + ' .kline[data-line="1"]');
    var ls = await kit.$eval(card(refs[0]) + ' .kline[data-line="1"]', function (e) { return e.getAttribute('data-state'); });
    check('held-line-tap', n >= 1 && ls === 'D' && bumps().length === 1, 'a 1.2 s press on a line (redraws_during_press=' + n + ') marks it done and the card shows it: state=' + ls + ' writes=' + bumps().length, { n: n, ls: ls });
    n = await heldPress(card(refs[1]) + ' button[data-act="V"]');
    var k = await count(kit);
    check('held-void', n >= 1 && k === '1 open' && /state=V/.test(bumps()[bumps().length - 1] || ''), 'a 1.2 s press on Void (redraws_during_press=' + n + ') voids: count=' + k, { n: n, k: k, b: bumps() });
    n = await heldPress(card(refs[0]) + ' button[data-act="D"]');
    k = await count(kit);
    check('held-bump', n >= 1 && k === '0 open' && /state=D/.test(bumps()[bumps().length - 1] || ''), 'a 1.2 s press on Bump (redraws_during_press=' + n + ') marks the order done: count=' + k, { n: n, k: k, b: bumps() });
    await kit.click('#k-recall', { timeout: 3000 }).catch(function () { /* disabled = nothing was bumped; the check below judges it */ }); await sleep(2500);
    check('recall-rebuilds-card', (await count(kit)) === '1 open' && (await kit.$$('.kcard')).length === 1, 'Recall puts exactly one card back', await count(kit));
    check('no-pageerrors', errs.length === 0, 'no uncaught page errors', errs.slice(0, 2));
  } catch (e) { console.log('§KDSP_CRASH ' + (e && e.stack || e)); V.f++; V.crash = 1; }
  try { await br.close(); } catch (e) { /* gone */ } server.close();
  console.log('§KDSP_VERDICT W-KDS-PRESS verdict=' + (V.crash ? 'CRASH' : V.j === 0 ? 'INCONCLUSIVE' : V.f ? 'FAIL' : 'PASS') + ' judged=' + V.j + ' failed=' + V.f);
  process.exit(!V.crash && V.j && !V.f ? 0 : 1);
})();
