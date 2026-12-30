// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// tab_nav.js — how a test (or a film) reaches a tab of the open window, by the user's own controls (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-DETAILPANE): down through the pane under the
//   form (a click selects the child, a click on the selected child opens it), up by the path's link, sideways by the menu of the path's bold name. No shortcut into the page's state.
//   goTab(page, spec, opts) — spec: the tab's index, its name, or { table }; opts.click(selector) replaces page.click (a film's visible pointer). -> true once that tab is the open one;
//   false when the window stayed where it was (a save was refused) or has no such tab.   tabs(page) -> [{ index, name, table, level, active }], the open window's tabs as this role is shown them.
'use strict';
const tabs = page => page.evaluate(() => (window.IdmpGridTab && window.IdmpGridTab.tabs ? window.IdmpGridTab.tabs() : []));
const tabNames = async page => (await tabs(page)).map(t => t.name);
const activeTab = async page => (await tabs(page)).filter(t => t.active)[0] || null;
async function goTab(page, spec, opts) {
  opts = opts || {}; const click = opts.click || (s => page.click(s, { timeout: 8000 })), max = opts.timeout || 9000;
  const until = async fn => { for (const t0 = Date.now(); Date.now() - t0 < max;) { if (await fn()) return true; await page.waitForTimeout(100); } return false; };
  const up = (ts, i) => { for (let j = i - 1; j >= 0; j--) if (ts[j].level === ts[i].level - 1) return j; return -1; };
  await until(async () => (await tabs(page)).length > 0);
  for (let step = 0; step < 12; step++) {
    const ts = await tabs(page), a = ts.findIndex(t => t.active);
    const want = typeof spec === 'number' ? spec : ts.findIndex(t => typeof spec === 'string' ? t.name.trim() === spec : String(t.table).toLowerCase() === String(spec.table).toLowerCase());
    if (want < 0 || !ts[want]) return false; if (a === want) return true;
    const chain = [want]; for (let p = up(ts, want); p >= 0; p = up(ts, p)) chain.unshift(p);
    const here = chain.indexOf(a), at = () => tabs(page).then(x => x.findIndex(t => t.active));
    if (here >= 0) {   // down: the next tab of the chain stands in the pane
      const next = chain[here + 1], tab = '#idmp-detail [data-tab-idx="' + next + '"]';
      if (await page.$('#idmp-detail-bar.shut')) { await click('#idmp-detail-bar'); await until(() => page.$(tab)); }
      for (let w = 0; w < 20 && !(await page.$(tab)); w++) await page.waitForTimeout(100); if (!(await page.$(tab))) return false;   // hidden by its display logic for this record
      if (!(await page.$(tab + '.sel'))) { await click(tab); if (!(await until(() => page.$(tab + '.sel')))) return false; await page.waitForTimeout(150); }
      await click(tab); if (!(await until(async () => (await at()) === next))) return false;
    } else {   // no common parent and no neighbour: a tab two levels under the one before it has no way in, in legacy too
      const mine = []; for (let p = up(ts, a); p >= 0; p = up(ts, p)) mine.push(p);
      const to = mine.filter(p => chain.indexOf(p) >= 0)[0];
      if (to != null) await click('#idmp-breadcrumb .bc-link[data-path="' + to + '"]');
      else { await click('#idmp-breadcrumb .bc-cur'); if (!(await page.waitForSelector('#idmp-bc-links', { timeout: 3000 }).catch(() => null))) return false; await click('#idmp-bc-links button:text-is("' + ts[chain[0]].name + '")'); }
      if (!(await until(async () => (await at()) !== a))) return false;
    }
    await page.waitForTimeout(200);
  }
  return false;
}
module.exports = { goTab, tabs, tabNames, activeTab };
