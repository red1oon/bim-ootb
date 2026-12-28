// SPDX-License-Identifier: MIT
// W-OFFLINE-FIRST-VISIT — spec: bim-compiler prompts/OFFLINE_HUB_SW_SCOPE_GAP.md §FIRST-VISIT. Read the §OFFLINE1 lines after every run.
// ISSUE: after ONE online visit to the Viewer / ERP, files the page had loaded did not load with the network cut (they were fetched before the service worker took control).
// HOW: fresh profile, one visit each, then the local server is CLOSED (a real cut, for the worker too), the HTTP cache is emptied, both pages are loaded again.
// PROVES: common/sw_backfill.js
'use strict';
const path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..');
const { serveBuilding } = require(path.join(ROOT, 'witness_kit/serve.js'));
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright')); }
const DB = process.env.OFFLINE_DB || os.homedir() + '/bim-ootb/buildings/Duplex_extracted.db';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LOCAL = /\.(js|mjs|css|json|wasm)$/;

(async () => {
  const s = await serveBuilding(DB, { root: ROOT });
  const br = await chromium.launch({ args: ['--no-sandbox'] }), ctx = await br.newContext(), pg = await ctx.newPage();
  let bad = [], seen = new Set();
  const note = u => { if (u.startsWith(s.base) && LOCAL.test(u.split('?')[0])) bad.push(u.slice(s.base.length + 1).split('?')[0]); };
  pg.on('requestfailed', r => note(r.url()));
  pg.on('response', r => { if (r.url().startsWith(s.base)) seen.add(r.url().split('?')[0]); if (r.status() >= 400) note(r.url()); });
  const apps = [
    ['viewer', s.page('viewer/viewer.html', 'ghost=1'), () => pg.waitForFunction(() => /DONE — /.test(document.body.innerText), null, { timeout: 240000 })],
    ['erp', s.base + '/erp/idempiere.html', () => pg.waitForSelector('#idmp-login-clients .nm', { timeout: 180000 })]];
  const loaded = {}, absent = {};
  for (const [name, url, done] of apps) { seen = new Set(); await pg.goto(url); await done(); await sleep(10000); loaded[name] = seen.size; absent[name] = bad.splice(0); }   // absent: already failing with the network UP
  await s.close(); await ctx.setOffline(true); await (await ctx.newCDPSession(pg)).send('Network.clearBrowserCache');
  let fail = 0, vacuous = 0;
  for (const [name, url, done] of apps) {
    bad = []; let reached = true;
    try { await pg.goto(url); await done(); await sleep(8000); } catch (e) { reached = false; console.log('§OFFLINE1_ERR ' + name + ' ' + e.message.split('\n')[0] + ' title=' + await pg.title().catch(() => '?') + ' body=' + JSON.stringify((await pg.evaluate(() => document.body.innerText).catch(() => '')).slice(0, 200)) + ' sw=' + await pg.evaluate(() => !!navigator.serviceWorker.controller).catch(() => '?')); }
    const files = [...new Set(bad)].filter(f => !absent[name].includes(f));
    if (absent[name].length) console.log('§OFFLINE1_ABSENT_ONLINE app=' + name + ' ' + JSON.stringify([...new Set(absent[name])]));
    console.log('§OFFLINE1 app=' + name + ' online_requests=' + loaded[name] + ' offline_reached=' + reached + ' offline_failed=' + files.length + ' ' + JSON.stringify(files));
    if (loaded[name] < 20) vacuous++; if (!reached || files.length) fail++;
  }
  await br.close();
  console.log('§OFFLINE1_VERDICT ' + (vacuous ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'));
  process.exit(vacuous || fail ? 1 : 0);
})().catch(e => { console.log('§OFFLINE1_VERDICT INCONCLUSIVE ' + e.stack); process.exit(1); });
