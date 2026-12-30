// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — test helper (bim-compiler build/erp/logs_s11/gb_SPEC.md). A new client's admin may use * and its one organisation, and the role page stands on *, as legacy's does
//   (RolePanel.updateOrganisationList; fixtures/legacy_signin_org.json, W-GENESIS-ACCESS A5). A witness that works in such a client chooses the organisation on the role page, as a user must.
//   Any other list (one entry, or several organisations as GardenWorld's) stays as the page set it. Call it after the role is chosen, before Log in.
'use strict';
async function chooseOwnOrg(page, client) {
  const r = await page.evaluate(() => { const s = document.getElementById('idmp-login-org'), from = s.value, own = Array.from(s.options).filter(o => Number(o.value) !== 0);
    if (own.length === 1 && s.options.length === 2) { s.value = own[0].value; s.dispatchEvent(new Event('change')); } return { offered: Array.from(s.options).map(o => o.text), stoodOn: from, chose: s.value }; });
  console.log('§SIGNIN-ORG ' + client + ' ' + JSON.stringify(r));
  return r;
}
module.exports = { chooseOwnOrg };
