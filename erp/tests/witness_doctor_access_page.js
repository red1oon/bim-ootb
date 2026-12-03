#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-DOCTOR-ACCESS-PAGE (bim-compiler prompts/SQL_DOCTOR.md §D10.17, claims A4 A5). READ THE LOG: every verdict is a §DAP line, the exit code is not the evidence. INCONCLUSIVE, never PASS, when no finding was produced.
// THE ISSUE (owner 2026-12-03): the doctor is for System and the GardenWorld reference client's admin (parity debugging), not for other roles or new clients. In a real page: the GardenWorld Admin sees the leaf, runs it, and a finding
//   opens the order on its record (the film's click-to-record); the GardenWorld User sees no leaf. The plugin is started once as System and persisted, as an administrator would.
// Command: node erp/tests/witness_doctor_access_page.js 2>&1 | tee /tmp/doctor_logs/doctor_access.log
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ERP = path.join(__dirname, '..'), ROOT = path.join(ERP, '..'), say = (s) => process.stdout.write(s + '\n');
let judged = 0, failed = 0;
const check = (key, rule, ok, info) => { judged++; if (!ok) failed++; say('  §DAP-CHECK key=' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' rule="' + rule + '"' + (ok ? '' : ' got=' + JSON.stringify(info).slice(0, 400))); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain' };
const W = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  let PW; try { PW = require(require('../../witness_kit/paths.js').nodeModule('playwright')); } catch (e) { say('§DAP verdict=INCONCLUSIVE judged=0 why=' + e.message); process.exit(2); }
  const srv = await new Promise((r) => { const s = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(b); }); }); s.listen(0, () => r(s)); }), port = srv.address().port;
  const br = await PW.chromium.launch({ headless: true }), ctx = await br.newContext({ viewport: { width: 1280, height: 900 } }), logs = [], errs = [];
  const mk = async () => { const p = await ctx.newPage(); p.on('console', (m) => { const t = m.text(); if (/§ZOOM |§PROC_LOGS|§DOCTOR-RUN/.test(t)) logs.push(t); }); p.on('pageerror', (e) => errs.push(e.message)); return p; };
  // 1. as System: start the plugin once and persist (an administrator's act)
  let pg = await mk(); await pg.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db', { waitUntil: 'networkidle', timeout: 90000 });
  await pg.waitForSelector('#idmp-login-clients .idmp-login-user', { timeout: 40000 });
  await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('System'))"); await pg.waitForSelector('#idmp-login-step1:visible');
  await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('System'))"); await pg.waitForSelector('#idmp-login-step2:visible'); await pg.click('#idmp-login-ok');
  await pg.waitForFunction(() => document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0, null, { timeout: 40000 });
  await pg.evaluate(async () => { await window.PluginEngine._reg().startBundle('org.kernel.doctor'); await window.PluginEngine.persist(); }); await pg.close();
  const leafOf = (page) => page.evaluate(() => { const f = document.getElementById('idmp-menu-filter'); f.value = 'SQL Doctor'; f.dispatchEvent(new Event('input', { bubbles: true })); return new Promise((res) => setTimeout(() => res(!![].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), (e) => e.offsetParent && /SQL Doctor/.test(e.textContent))), 400)); });
  const as = async (user) => { const p = await mk(); await p.goto('http://localhost:' + port + '/erp/idempiere.html?seed=ad_seed.db&login=' + user, { waitUntil: 'networkidle', timeout: 90000 });
    await p.waitForFunction(() => window.__idmpFieldHelp && window.__idmpFieldHelp.menu().windows.length > 0 && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 40000 }).catch(async () => { const u = await p.$('#idmp-login-users .idmp-login-user:not(.disabled)'); if (u) { await u.click(); const o = await p.$('#idmp-login-ok'); if (o) await o.click(); } await p.waitForFunction(() => window.__idmpFieldHelp && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 40000 }); }); return p; };
  // 2. A4: GardenWorld Admin
  pg = await as('GardenAdmin'); const role = await pg.evaluate(() => window.APP && (window.APP.roleId != null ? window.APP.roleId : (window.APP.role && window.APP.role.id)));
  const leafA = await leafOf(pg); check('A4a-admin-sees-leaf', 'logged in as GardenWorld Admin (role ' + role + ') the SQL Doctor leaf is in the menu', leafA, { role });
  await pg.evaluate(() => { const r = [].find.call(document.querySelectorAll('#idmp-tree .idmp-row.leaf'), (e) => e.offsetParent && /SQL Doctor/.test(e.textContent)); if (r) r.click(); }); await W(1500);
  await pg.evaluate(() => { const b = [].find.call(document.querySelectorAll('.idmp-procpane button'), (x) => /^run$/i.test(x.textContent.trim())); if (b) b.click(); }); await pg.waitForSelector('.idmp-procresult', { timeout: 120000 }).catch(() => {}); await W(500);
  const res = await pg.evaluate(() => { const p = document.querySelector('.idmp-procresult'); if (!p) return null; const a = [].find.call(p.querySelectorAll('a.pl-link'), (x) => x.dataset.zoomWindow === '143' && /DOC-TOTALS/.test(x.textContent)) || p.querySelector('a.pl-link'); return { summary: (p.querySelector('.msg') || {}).textContent, links: p.querySelectorAll('a.pl-link').length, w: a && a.dataset.zoomWindow, rid: a && a.dataset.zoomRecord, text: a && a.textContent.slice(0, 80) }; });
  say('§DAP-RUN ' + JSON.stringify(res));
  if (!res || !res.links) { say('§DAP verdict=INCONCLUSIVE judged=' + judged + ' why=no finding was produced as GardenWorld Admin'); await br.close(); srv.close(); process.exit(2); }
  const n0 = logs.length; await pg.evaluate(() => { const a = [].find.call(document.querySelectorAll('.idmp-procresult a.pl-link'), (x) => x.dataset.zoomWindow === '143' && /DOC-TOTALS/.test(x.textContent)) || document.querySelector('.idmp-procresult a.pl-link'); if (a) a.click(); }); await W(2500);
  const z = logs.slice(n0).find((t) => /§ZOOM /.test(t)) || '';
  check('A4b-finding-opens-the-record', 'clicking the finding opens window ' + res.w + ' on record ' + res.rid + ' (landed=true) as GardenWorld Admin: the click-to-record of the film', new RegExp('§ZOOM window=' + res.w + ' \\S+=' + res.rid + ' .*landed=true').test(z), { z: z.slice(0, 160) });
  await pg.close();
  // 3. A5: GardenWorld User
  pg = await as('GardenUser'); const leafU = await leafOf(pg); const roleU = await pg.evaluate(() => window.APP && (window.APP.roleId != null ? window.APP.roleId : (window.APP.role && window.APP.role.id)));
  check('A5-user-no-leaf', 'logged in as GardenWorld User (role ' + roleU + ') there is NO SQL Doctor leaf', !leafU && String(roleU) !== String(role), { leafU, roleU });
  check('DAP-no-page-errors', '0 page errors across the run', errs.length === 0, errs.slice(0, 2));
  await br.close(); srv.close();
  say('§DAP verdict=' + (!judged ? 'INCONCLUSIVE' : failed ? 'FAIL' : 'PASS') + ' judged=' + judged + ' failed=' + failed);
  process.exit(failed ? 1 : 0);
})().catch((e) => { say('§DAP-CRASH ' + (e && e.stack || e)); process.exit(1); });
