// ⚠ DO NOT REMOVE — PROBE P-DEEPLINK-DEVICE (real page, headless) for the owner's rule 2026-12-06: "It should bypass if the local first already logged in."
// ISSUE: the viewer's push link (../erp/idempiere.html?client=garden&window=130&record=<id>) stopped at the ERP login screen even when this device was already signed in.
// Checks: (1) a profile that logged in once (?login=GardenAdmin → the ledger's open ad_session row) then opens the deep link → §IDEMPIERE-DEVICELOGIN user=… + §IDEMPIERE-DEEPLINK
//   landed, the login screen hidden · (2) a FRESH profile (nobody signed in) → §IDEMPIERE-DEVICELOGIN none, the login screen shown (no demo fallback) · 0 page errors.
// RUN: node erp/tests/probe_deeplink_device_login.js   READ ITS OUTPUT; the exit code is not evidence.
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.mjs': 'text/javascript' };
const sleep = ms => new Promise(r => setTimeout(r, ms)), REC = process.env.REC || '101';
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  async function open(ctx, url, waitFor) { const pg = await ctx.newPage(), errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§IDEMPIERE|§UDP8-SESSION/.test(t)) logs.push(t); }); pg.on('dialog', d => d.dismiss());
    await pg.goto(o + url, { waitUntil: 'domcontentloaded', timeout: 120000 }); for (let i = 0; i < 160 && !logs.some(l => waitFor.test(l)); i++) await sleep(500); await sleep(2500);
    const st = await pg.evaluate(() => ({ login: (document.getElementById('idmp-login') || {}).style ? getComputedStyle(document.getElementById('idmp-login')).display : '?', role: window.APP ? window.APP.roleId : null }));
    return { pg, errs, logs, st }; }
  const link = '/erp/idempiere.html?seed=ad_seed.db&client=garden&window=130&record=' + REC;
  // (1) the same profile: log in once, then the deep link
  const ctx = await br.newContext({ viewport: { width: 1400, height: 900 } });
  const a = await open(ctx, '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin', /§UDP8-SESSION open/); console.log('§PROBE login once: ' + (a.logs.find(l => /§UDP8-SESSION open/.test(l)) || 'no session line').slice(0, 220)); await a.pg.close();
  const b = await open(ctx, link, /§IDEMPIERE-DEEPLINK|§IDEMPIERE-DEVICELOGIN none/);
  const dl = b.logs.find(l => /§IDEMPIERE-DEVICELOGIN/.test(l)) || 'NO DEVICELOGIN LINE', dk = b.logs.find(l => /§IDEMPIERE-DEEPLINK/.test(l)) || 'NO DEEPLINK LINE';
  console.log('§PROBE signed-in device → link: ' + dl + ' · ' + dk + ' · login screen display=' + b.st.login + ' → ' + (/user=/.test(dl) && /landed/.test(dk) && b.st.login === 'none' ? 'bypassed, landed OK' : 'WRONG'));
  // (2) a fresh profile: nobody signed in
  const ctx2 = await br.newContext({ viewport: { width: 1400, height: 900 } });
  const c = await open(ctx2, link, /§IDEMPIERE-DEVICELOGIN|§IDEMPIERE login-client-preselect/); await sleep(1500);
  const st2 = await c.pg.evaluate(() => getComputedStyle(document.getElementById('idmp-login')).display), dl2 = c.logs.find(l => /§IDEMPIERE-DEVICELOGIN/.test(l)) || 'NO DEVICELOGIN LINE';
  console.log('§PROBE fresh device → link: ' + dl2 + ' · login screen display=' + st2 + ' → ' + (/none -> login screen/.test(dl2) && st2 !== 'none' && c.st.role == null ? 'login screen shown OK' : 'WRONG'));
  console.log('§PROBE page errors ' + (a.errs.length + b.errs.length + c.errs.length) + ' ' + JSON.stringify(a.errs.concat(b.errs, c.errs).slice(0, 3)));
  await br.close(); srv.close();
})().catch(e => { console.log('§PROBE ERROR ' + (e && e.stack || e)); process.exit(1); });
