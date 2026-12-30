// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-DONATE-OUT (bim-compiler prompts/SHEET_FRONT_DOOR.md §32; owner 2026-11-29, verbatim: "Remove donate page from our Kernel ERP" and "Kernel ERP will not carry any request for donation advert").
//   READ THE LOG: the §DASH_OVERLAY line carries the evidence, the exit code does not.
// THE ISSUE: the stock seed's Home carries the "Donate" gadget (PA_DashboardContent 200005, an HTML row that frames https://www.idempiere.org/short-donate/) - the one request that left the machine.
//   It goes BY DATA, the way an administrator of legacy does it: the row stays in the table and its IsActive becomes 'N' (the Home's selection - overlay/dashboard_home.js, MDashboardContentAccess /
//   DashboardController - already keeps only IsActive='Y' rows). No code names the gadget at draw time; the row is not deleted.
// A DIFFERENCE FROM THE STOCK SEED that exists in the owner's own words above (the twin rule, CLAUDE.md TWIN CARDINAL RULE: a difference must be so cited). Nothing else differs.
// WHY A BOOT OVERLAY AND NOT A LINE OF patches/ad_seed.db.sql: that file is hashed into the Team BASE (team_sync.js hashBase) and no base-upgrade path exists, so a line there turns every already-paired
//   team 'base-mismatch' (the same finding as ad_site_task_overlay.js, #3522). This runs on every boot on the loaded handle AFTER the seed patch has inserted the row (idempiere.html), so it reaches a fresh
//   profile and a profile whose stored books already hold the row as active. Idempotent, device-local, the same result on every device, outside the base identity.
(function (global) {
  'use strict';
  function log(m) { try { console.log(m); } catch (e) {} }
  // [id, uu, name, why]: a row is switched off only when its id AND its UU match (a different row that reuses the id is never touched).
  var OFF = [
    [200005, '961920e4-bf1d-492a-98a7-783c6f7c1d75', 'Donate', 'owner 2026-11-29: "Remove donate page from our Kernel ERP"'],
  ];
  // ensure(db) - a sql.js Database. Returns { off, already, absent, skipped }. Idempotent.
  function ensure(db) {
    var off = 0, already = 0, absent = 0, skipped = 0;
    OFF.forEach(function (r) {
      try {
        if (!db.exec('PRAGMA table_info("pa_dashboardcontent")').length) { skipped++; return; }
        var have = db.exec("SELECT isactive FROM pa_dashboardcontent WHERE pa_dashboardcontent_id = " + r[0] + " AND pa_dashboardcontent_uu = '" + r[1] + "'");
        if (!have.length) { absent++; return; }
        if (have[0].values[0][0] === 'N') { already++; return; }
        db.run("UPDATE pa_dashboardcontent SET isactive = 'N' WHERE pa_dashboardcontent_id = " + r[0] + " AND pa_dashboardcontent_uu = '" + r[1] + "'"); off++;
      } catch (e) { skipped++; log('§DASH_OVERLAY ' + r[0] + ' skipped: ' + (e && e.message)); }
    });
    log('§DASH_OVERLAY off=' + off + ' already=' + already + ' absent=' + absent + ' skipped=' + skipped + ' (seed Home content rows switched off by data: ' + OFF.map(function (r) { return r[0] + ' ' + r[2]; }).join(', ') + '; boot overlay, outside the team base hash)');
    return { off: off, already: already, absent: absent, skipped: skipped };
  }
  // isOff(id): the selection rule (overlay/dashboard_home.js select) asks this too, so a row switched on again in the books or by a signed change still reaches no screen: Home, side panel, Manage Gadgets.
  //   Owner, 2026-12-24: "DOnate gadget can be removed. Just keep them off."
  function isOff(id) { return OFF.some(function (r) { return r[0] === Number(id); }); }
  var API = { ensure: ensure, isOff: isOff, OFF: OFF };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.AdDashboardOverlay = API;
})(typeof window !== 'undefined' ? window : globalThis);
