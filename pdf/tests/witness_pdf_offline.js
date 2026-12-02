#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-PDF-OFFLINE (bim-compiler prompts/SHEET_FRONT_DOOR.md §53.3 method, applied to the PDF page). READ THE LOG after every run: the §PDFOFFLINE lines are the evidence, the exit code is not.
// ISSUE: "offline is what we sell" - the PDF page's service worker listed only the files of the first screen; Organise, Mark (pdf-lib, door_*, sheet_door) loaded lazily and answered 503 with the network off (measured 2026-12-02).
// JUDGED: pdf/index.html is served locally, its worker installs, the page reloads under its control, then the SERVER IS STOPPED (page-level offline emulation does not reach the worker's own fetches). Every .js file index.html names (script tags and
//   loader literals) must answer 200 from the worker's cache. NEGATIVE CONTROL: a never-fetched file must not answer 200, else INCONCLUSIVE. The worker file itself (sw.js) is not a cached asset and is not judged.
// Command: env -u DBUS_SESSION_BUS_ADDRESS node pdf/tests/witness_pdf_offline.js
'use strict';
const path = require('path'), os = require('os'), http = require('http'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..'), say = s => console.log(s);
let PUP = null; try { PUP = require(process.env.PDFOFF_PUPPETEER || path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); } catch (e) { /* INCONCLUSIVE below */ }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.pdf': 'application/pdf', '.md': 'text/markdown', '.png': 'image/png', '.svg': 'image/svg+xml' };
const html = fs.readFileSync(path.join(ROOT, 'pdf/index.html'), 'utf8');
const names = Array.from(new Set((html.match(/['"]((?:\.\.\/)*[A-Za-z0-9_\/.-]+\.js)(?:\?[^'"]*)?['"]/g) || []).map(s => s.replace(/^['"]|['"]$/g, '').replace(/\?.*$/, '')).filter(n => !/^https?:/.test(n) && n !== 'sw.js'))).filter(n => fs.existsSync(path.resolve(ROOT, 'pdf', n)));
const socks = new Set(), srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(ROOT, u); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
srv.on('connection', c => { socks.add(c); c.on('close', () => socks.delete(c)); });
(async () => {
  say('§PDFOFFLINE-LOAD files-read-from-index.html=' + names.length);
  if (!PUP || names.length < 15) { say('§PDFOFFLINE-VERDICT INCONCLUSIVE ' + (!PUP ? 'no puppeteer' : 'file list too short (' + names.length + ')')); process.exit(2); }
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/pdf/', env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS;
  const br = await PUP.launch({ headless: true, args: ['--no-sandbox', '--disable-gpu'], env }), pg = await br.newPage();
  await pg.goto(base, { waitUntil: 'load' }); await pg.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await new Promise(r => setTimeout(r, 2500));
  await pg.reload({ waitUntil: 'load' }); await new Promise(r => setTimeout(r, 3000));
  const ctl = await pg.evaluate(() => !!navigator.serviceWorker.controller); say('§PDFOFFLINE-CONTROLLED ' + ctl);
  srv.close(); socks.forEach(c => c.destroy()); await new Promise(r => setTimeout(r, 500));
  const get = f => pg.evaluate(async u => { try { return (await fetch(u)).status; } catch (e) { return 'ERR'; } }, new URL(f, base).href);
  const ctrl = await get('../prompts/zz_never_fetched.md'), miss = [];
  for (const f of names) { const s = await get(f); if (s !== 200) { miss.push(f); say('§PDFOFFLINE-FILE ' + f + ' status=' + s); } }
  say('§PDFOFFLINE-CONTROL status=' + ctrl + (ctrl === 200 ? ' (BLIND)' : ' (offline is seen)'));
  await br.close();
  const bad = !ctl || ctrl === 200;
  say('§PDFOFFLINE-VERDICT ' + (bad ? 'INCONCLUSIVE controlled=' + ctl + ' control=' + ctrl : miss.length ? 'FAIL missing=' + miss.length + ' of ' + names.length + ' ' + JSON.stringify(miss) : 'PASS judged=' + names.length));
  process.exit(bad ? 2 : miss.length ? 1 : 0);
})().catch(e => { say('§PDFOFFLINE-ERROR ' + (e && e.stack || e)); process.exit(1); });
