// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — ORACLE for W-GENESIS-ACCESS A5 (bim-compiler build/erp/logs_s11/gb_SPEC.md). READ THE LOG (§LEGO lines), not the exit code.
// Reads the RUNNING legacy role page (RolePanel.updateOrganisationList :679-727, Login.getOrgs) for the admin and the user that legacy's own Initial Client Setup made (client 1000000, first sign-in, no stored preference):
//   the organisations in their order and the one it stands on. The role step is left with Cancel: no session on a role is opened, no preference is stored.
// Run (pilot shared): flock ~/.cache/bim_bridge/pilot.lock node erp/tests/oracle_legacy_signin_org.js
'use strict';
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright')), fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'fixtures', 'legacy_signin_org.json'), R = { source: 'running pilot, role page, client 1000000 (legacy Initial Client Setup)', capturedAt: new Date().toISOString(), users: {} };
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });
  try { for (const u of ['ShopDay1012142417Admin', 'ShopDay1012142417User']) {   // MSetup.java: a new client's users have their name as password
    const pg = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), wait = ms => pg.waitForTimeout(ms);
    const idle = async () => { for (let i = 0; i < 60; i++) { await wait(250); if (await pg.evaluate(() => !window.zAu || !zAu.processing()).catch(() => false)) break; } await wait(300); };
    const combos = () => pg.evaluate(() => Array.from(document.querySelectorAll('.z-combobox')).filter(e => e.offsetParent).map(e => { const w = zk.Widget.$(e), items = []; for (let c = w.firstChild; c; c = c.nextSibling) items.push(c.getLabel());
      const tr = e.closest('tr'); return { row: tr ? tr.innerText.trim().split('\n')[0] : '', value: w.getValue(), items, off: w.isDisabled() }; }));
    await pg.goto(process.env.LEGACY_URL || 'http://127.0.0.1:8088/webui/', { waitUntil: 'load', timeout: 60000 }); await pg.waitForSelector('input.z-textbox[type=password]');
    await pg.fill('input.z-textbox[type=text]', u); await pg.fill('input.z-textbox[type=password]', u); await pg.click('button.login-btn.btn-ok'); await wait(3000); await idle();
    const text = await pg.evaluate(() => document.body.innerText.slice(0, 300)); R.users[u] = await combos(); console.log('§LEGO ' + u + ' ' + JSON.stringify(R.users[u])); if (R.users[u].length < 3) console.log('§LEGO-PAGE ' + JSON.stringify(text));
    const cn = pg.locator('button.login-btn.btn-cancel'); if (await cn.count()) { await cn.first().click(); await idle(); console.log('§LEGO cancelled'); }
    await pg.close();
  } fs.writeFileSync(OUT, JSON.stringify(R, null, 1) + '\n'); console.log('§LEGO wrote ' + path.basename(OUT)); } finally { await b.close(); }
})().catch(e => { console.log('§LEGO CRASH ' + (e.stack || e)); process.exit(2); });
