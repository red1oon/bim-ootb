#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-DOOR-OFFLINE (bim-compiler prompts/SHEET_FRONT_DOOR.md §53.3). READ THE LOG after every run: the §DOOROFFLINE lines are the evidence, the exit code is not.
// ISSUE: "air-gap / offline is what we sell" - but the files a FIRST file drop loads (sheet engine, readers, pdf.js and its worker) were lazy and NOT precached, so a first drop with the network gone failed (measured 2026-12-02: 16 of 18 answered 503).
// WHAT IS JUDGED: the list of files is READ from erp/overlay/door_drop.js (its LOAD, PDF_LOAD and WORKER literals) - never typed here. The tree is served locally, erp/erp.html registers the service worker, the page reloads under its control,
//   then the SERVER IS STOPPED (page-level offline emulation does not reach the worker's own fetches: measured, the first probe said 200 for everything). Each file is fetched from the page: it must answer 200 from the worker's cache.
//   NEGATIVE CONTROL: a file never requested (pdf/README.md) must NOT answer 200, else the instrument cannot see offline = INCONCLUSIVE. door_drop.js itself is loaded at boot by idempiere.html (not by erp.html): judged only when listed in the shell's cache.
// Command: env -u DBUS_SESSION_BUS_ADDRESS node erp/tests/witness_door_offline.js
'use strict';
const path = require('path'), os = require('os'), http = require('http'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..'), say = s => console.log(s);
let PUP = null; try { PUP = require(process.env.DOORDROP_PUPPETEER || path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); } catch (e) { /* INCONCLUSIVE below */ }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css' };
const src = fs.readFileSync(path.join(ROOT, 'erp/overlay/door_drop.js'), 'utf8');
const block = (src.match(/var LOAD = \[[\s\S]*?WORKER = '[^']+';/) || [''])[0];
const FILES = Array.from(new Set((block.match(/'\.\.\/[^'?]+\.js(?=[?'])/g) || []).concat(block.match(/WORKER = '(\.\.\/[^']+)'/) ? [block.match(/WORKER = '(\.\.\/[^']+)'/)[1].replace(/^/, "'")] : []).map(x => x.replace(/^'/, ''))));
const socks = new Set(), srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, p); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
srv.on('connection', c => { socks.add(c); c.on('close', () => socks.delete(c)); });
(async () => {
  say('§DOOROFFLINE-LOAD files-read-from-door_drop.js=' + FILES.length);
  if (!PUP || FILES.length < 15) { say('§DOOROFFLINE-VERDICT INCONCLUSIVE ' + (!PUP ? 'no puppeteer' : 'the file list could not be read (' + FILES.length + ')')); process.exit(2); }
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/erp/', env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS;
  const br = await PUP.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env }), pg = await br.newPage();
  await pg.goto(base + 'erp.html', { waitUntil: 'load' }); await pg.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await new Promise(r => setTimeout(r, 1500));
  await pg.reload({ waitUntil: 'load' }); await new Promise(r => setTimeout(r, 4000));
  const ctl = await pg.evaluate(() => !!navigator.serviceWorker.controller); say('§DOOROFFLINE-CONTROLLED ' + ctl);
  srv.close(); socks.forEach(c => c.destroy()); await new Promise(r => setTimeout(r, 500));   // the server is GONE
  const get = f => pg.evaluate(async u => { try { return (await fetch(u)).status; } catch (e) { return 'ERR'; } }, new URL(f, base + 'overlay/').href);   // the literals resolve against erp/overlay/ (door_drop.js BASE)
  const ctrl = await get('../../pdf/README.md'), miss = [];
  for (const f of FILES) { const s = await get(f); say('§DOOROFFLINE-FILE ' + f + ' status=' + s); if (s !== 200) miss.push(f); }
  say('§DOOROFFLINE-CONTROL pdf/README.md status=' + ctrl + (ctrl === 200 ? ' (BLIND)' : ' (offline is seen)'));
  await br.close();
  const bad = !ctl || ctrl === 200;
  say('§DOOROFFLINE-VERDICT ' + (bad ? 'INCONCLUSIVE controlled=' + ctl + ' control=' + ctrl : miss.length ? 'FAIL missing=' + miss.length + ' of ' + FILES.length + ' ' + JSON.stringify(miss) : 'PASS judged=' + FILES.length) + '');
  process.exit(bad ? 2 : miss.length ? 1 : 0);
})().catch(e => { say('§DOOROFFLINE-ERROR ' + (e && e.stack || e)); process.exit(1); });
