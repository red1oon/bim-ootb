#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE: W-COURSE-MOVE (prompts/SPEC_ERP_COURSE_FAULTS.md B and C). READ THE LOG: the §COURSE_MOVE lines; the exit code is not the evidence.
// ISSUE C: a Document Type made in this session (Copy Record of Material Movement) gave its documents no Document Action: the button opened nothing. ISSUE B: on an Inventory Move from one warehouse to another, the small button of Locator To offered the places of the warehouse the goods leave, so the goods could not be sent. On the real page: a move from HQ
//   Warehouse to Store Central, of that new type, is saved, its Document Action is pressed, a line is begun, and the list behind each of the two buttons is compared with the active locators of ITS warehouse in the database.
// PROVES: erp/ad_field_dialogs.js locator, erp/model_master.js docTypeAfterNew, erp/idempiere.html _roleCtxFor
// Command: node erp/tests/witness_course_move.js     (ERP_DIR=<another erp folder> serves that code: the red run is the code before the mend)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require(require('../../witness_kit/paths.js').nodeModule('playwright')), ROOT = path.join(process.env.ERP_DIR || path.join(__dirname, '..'), '..'), say = (s) => process.stdout.write(s + '\n');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
let judged = 0, failed = 0, crash = null;
const check = (key, ok, info) => { judged++; if (!ok) failed++; say('  §COURSE_MOVE-CHECK ' + key + ' ' + (ok ? 'OK' : 'FAIL') + ' ' + JSON.stringify(info)); };
(async () => {
  await new Promise((r) => srv.listen(0, r)); const br = await chromium.launch({ headless: true }), pg = await br.newPage({ viewport: { width: 1440, height: 810 } }), errs = [], lines = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (/§FDLG locator/.test(m.text())) lines.push(m.text()); });
  try {
    await pg.goto('http://localhost:' + srv.address().port + '/erp/idempiere.html?lang=en_US', { waitUntil: 'networkidle' });
    await pg.waitForFunction(() => !!window.__idmpDb && document.querySelectorAll('#idmp-login-clients > *').length > 0, null, { timeout: 60000 });
    await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('GardenWorld'))"); await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('GardenAdmin'))"); await pg.click('#idmp-login-ok');
    await pg.waitForFunction(() => document.querySelectorAll('#idmp-tree > *').length > 0);
    const F = (c) => '#idmp-inline-mount [data-col="' + c + '"]', rest = (ms) => pg.waitForTimeout(ms), tb = async (k) => { await pg.locator('#idmp-toolbar [data-tb="' + k + '"]').first().click(); await rest(1500); };
    const pick = async (c, re) => { const o = (await pg.$$eval(F(c) + ' option', (x) => x.map((y) => ({ v: y.value, t: y.text })))).find((x) => x.v && re.test(x.t)); if (!o) throw new Error('no option ' + c + ' ' + re); await pg.selectOption(F(c), o.v); await rest(500); return Number(o.v); };
    const open = async (n) => { await pg.keyboard.press('Alt+g'); await rest(400); await pg.fill('#idmp-search', ''); await pg.keyboard.type(n); await pg.waitForSelector('#idmp-gpop .gs-row'); await rest(400); await pg.keyboard.press('Enter'); await pg.waitForFunction((t) => (document.querySelector('#idmp-breadcrumb') || {}).innerText && document.querySelector('#idmp-breadcrumb').innerText.indexOf(t) >= 0, n, { timeout: 20000 }).catch(() => {}); await rest(2500); };
    await open('Document Type'); if (!(await pg.$('#idmp-find-ov [data-find-ok]'))) await tb('find'); await pg.locator('#idmp-find-ov [data-find-col="Name"], #idmp-find-ov [data-col="name"], #idmp-find-ov input[type="text"]').first().waitFor();
    const nameAt = await pg.evaluate(() => { const l = [...document.querySelectorAll('#idmp-find-ov label, #idmp-find-ov td, #idmp-find-ov span, #idmp-find-ov div')].filter((e) => e.children.length === 0 && e.textContent.trim() === 'Name')[0]; if (!l) return null; let n = l; while (n && !n.querySelector('input[type="text"], input:not([type])')) n = n.parentElement; const i = n.querySelector('input[type="text"], input:not([type])'); i.setAttribute('data-wcm', '1'); return true; });
    if (!nameAt) throw new Error('the Find window has no Name'); await pg.fill('[data-wcm="1"]', 'Material Movement'); await pg.click('#idmp-find-ov [data-find-ok]'); await rest(1500);
    await tb('copy'); await pg.fill(F('name'), 'Course move'); await pg.locator(F('name')).first().blur(); await tb('save'); await rest(1000);
    await open('Inventory Move');
    await pg.waitForSelector('#idmp-toolbar [data-tb="new"]', { state: 'attached' }); await rest(1500); await tb('new'); await pg.waitForSelector(F('m_warehouse_id'));
    await pick('ad_org_id', /^HQ/); await pick('c_doctype_id', /^Course move/); const from = await pick('m_warehouse_id', /HQ Warehouse/), to = await pick('m_warehouseto_id', /Store Central/); await tb('save');
    await pg.locator('#idmp-content [data-proc-btn="DocAction"]').first().click(); const box = await pg.waitForSelector('#idmp-docaction-ov .idmp-docaction', { timeout: 8000 }).catch(() => null), acts = box ? await pg.$$eval('#idmp-docaction-ov select option', (o) => o.map((x) => x.value).filter(Boolean)) : [];
    check('M1 Document Action of a move of the new type offers its actions', acts.indexOf('CO') >= 0 && acts.indexOf('VO') >= 0, { box: !!box, actions: acts }); if (box) { await pg.keyboard.press('Escape'); await rest(600); if (await pg.$('#idmp-docaction-ov')) await pg.evaluate(() => document.getElementById('idmp-docaction-ov').remove()); }
    await require('./tab_nav.js').goTab(pg, { table: 'M_MovementLine' }); await rest(900); if (!(await pg.$(F('m_locatorto_id')))) await tb('new');
    const places = (w) => pg.evaluate((w) => window.__idmpDb.exec("SELECT m_locator_id FROM m_locator WHERE isactive='Y' AND ad_client_id IN (0,11) AND m_warehouse_id=" + w + ' ORDER BY 1')[0].values.map((r) => r[0]), w);
    const offered = async (c) => { await pg.locator('#idmp-inline-mount .cfbox:has([data-col="' + c + '"]) .cfbtn').first().click(); await pg.waitForSelector('#idmp-locator select[data-fd="locator"]'); const v = await pg.$$eval('#idmp-locator select[data-fd="locator"] option', (o) => o.filter((x) => x.value).map((x) => Number(x.value)).sort((a, b) => a - b)); await pg.keyboard.press('Escape'); await rest(500); if (await pg.$('#idmp-locator')) await pg.evaluate(() => document.getElementById('idmp-locator').remove()); return v; };
    const A = await places(from), B = await places(to), a = await offered('m_locator_id'), b = await offered('m_locatorto_id'); lines.forEach((l) => say('  page: ' + l));
    if (from === to || !A.length || !B.length || String(A) === String(B)) { crash = new Error('the two warehouses hold the same places: nothing to tell apart'); }
    else { check('L1 Locator offers the places of Warehouse', String(a) === String(A), { warehouse: from, offered: a, want: A }); check('L2 Locator To offers the places of Warehouse To', String(b) === String(B), { warehouse: to, offered: b, want: B }); check('L3 no page error', !errs.length, errs.slice(0, 3)); }
  } catch (e) { crash = e; }
  await br.close(); srv.close(); if (crash) say('§COURSE_MOVE crash ' + (crash.stack || crash));
  say('§COURSE_MOVE verdict=' + (failed ? 'FAIL' : crash || !judged ? 'INCONCLUSIVE' : 'PASS') + ' judged=' + judged + ' failed=' + failed); process.exit(failed ? 1 : crash || !judged ? 3 : 0);
})();
