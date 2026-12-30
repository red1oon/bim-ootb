// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// doc_action.js — how a test (or a film) reads and runs a document's actions by the user's own controls: the form's Document Action button, then its dialog (bim-compiler prompts/ERP_IDEMPIERE_UX_PARITY.md §LF-FORMBUTTONS).
//   list(page) -> the action values offered, [] when the button opens no dialog, null when the form has no such button (the dialog is cancelled).   run(page, 'CO', { click }) -> true once OK is pressed, false when not offered.
'use strict';
const BTN = '#idmp-content [data-proc-btn="DocAction"]', DLG = '#idmp-docaction-ov';
async function open(page, o) {
  const click = o.click || (s => page.click(s, { timeout: 15000 }));
  if (!(await page.waitForSelector(BTN + ':not([disabled])', { timeout: o.timeout || 15000 }).catch(() => null))) return null;
  await click(BTN); return !!(await page.waitForSelector(DLG, { timeout: o.open || 2500 }).catch(() => null));
}
const values = page => page.$$eval(DLG + ' option', e => e.map(x => x.value));
async function list(page, o) { const r = await open(page, o || {}); if (!r) return r === null ? null : []; const v = await values(page); await page.click(DLG + ' [data-docaction="cancel"]'); return v; }
async function run(page, code, o) {
  o = o || {}; if (!(await open(page, o))) return false;
  if ((await values(page)).indexOf(code) < 0) { await page.click(DLG + ' [data-docaction="cancel"]'); return false; }
  await page.selectOption(DLG + ' select', code); if (o.pause) await o.pause(); await (o.click || (s => page.click(s)))(DLG + ' [data-docaction="ok"]'); return true;
}
module.exports = { list, run, BTN, DLG };
