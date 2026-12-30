#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-PALETTE-LINKOUT (prompts/SPEC_PALETTE_LIBRARY.md §4a, L3a). Read the log after every run; an exit code is not evidence.
 * ISSUE: "the palette holds only the open model's types: there is no way from it to the free libraries".
 * The real Palette button, the real "Find on…" row (kind select, size field, provider buttons). window.open is recorded (never followed: the
 * witness must not reach the providers); every request the page makes is logged by puppeteer. A claim that judged nothing prints INCONCLUSIVE.
 *   F1 the row exists in the Palette panel (RED on main: none)
 *   F2 door + "900 x 2100" + NBS Source → ONE window.open of exactly https://source.thenbs.com/ with '_blank' + 'noopener' (the terms: home page only),
 *      the §PALETTE-FIND line's query = "door 900 × 2100 mm"
 *   F3 door + BIMobject → the interior-doors category page; window + BIMobject → the home page
 *   F4 the page made 0 requests to any provider host
 *   F5 a size that is not "w x h" (e.g. "Duplex' OR 1") is refused, nothing opened
 *   F6 offline (network emulated off) → the row is hidden; online again → shown
 * usage: flock /tmp/claude-1000/browser.lock timeout 600 node modeller/tests/witness_palette_linkout.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const HOSTS = /thenbs\.com|bimobject\.com|bimandco\.com/i;

runE2E('W-PALETTE-LINKOUT', async (t) => {
  const pg = t.pg, provReq = [];
  pg.on('request', r => { if (HOSTS.test(r.url())) provReq.push(r.url()); });
  const inc = (name, why) => { console.log('§PL INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };
  await pg.evaluate(() => { window.__opened = []; window.open = function (u, n, f) { window.__opened.push([String(u), String(n), String(f)]); return null; }; });
  const m0 = t.slog.length; await t.clickSel('#b-palette');
  { const t0 = Date.now(); while (Date.now() - t0 < 30000 && !t.slog.slice(m0).some(l => /panel open/.test(l))) await sleep(200); }
  const has = await pg.evaluate(() => !!document.getElementById('pal-find'));
  console.log('§PL F1 panel=' + (t.slog.slice(m0).find(l => /panel open/.test(l)) || '(no panel line)').slice(0, 120) + ' row=' + has);
  t.assert('F1 the Palette panel has a "Find on…" row', has, String(has));
  if (!has) { ['F2', 'F3', 'F4', 'F5', 'F6'].forEach(k => inc(k, 'no Find on… row')); return; }
  const go = async (kind, size, prov) => {
    await pg.select('#pal-find-kind', kind); await pg.click('#pal-find-size', { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (size) await pg.keyboard.type(size);
    const n0 = await pg.evaluate(() => window.__opened.length), mk = t.slog.length;
    await pg.click('.pal-find-go[data-p="' + prov + '"]'); await sleep(300);
    const l = t.slog.slice(mk).find(x => /§PALETTE-FIND|§PALETTE-FIND-REFUSE/.test(x)) || null, o = await pg.evaluate(n => window.__opened.slice(n), n0);
    console.log('§PL go ' + kind + ' "' + size + '" ' + prov + ' → ' + JSON.stringify(o) + ' | ' + (l || '(no line)').slice(0, 220)); return { l, o };
  };
  const a = await go('door', '900 x 2100', 'nbs');
  t.assert('F2 door + 900 x 2100 + NBS Source → ONE window.open(https://source.thenbs.com/, _blank, noopener), query "door 900 × 2100 mm"',
    a.o.length === 1 && a.o[0][0] === 'https://source.thenbs.com/' && a.o[0][1] === '_blank' && /noopener/.test(a.o[0][2]) && /query="door 900 × 2100 mm"/.test(a.l || ''), JSON.stringify(a.o));
  const b = await go('door', '', 'bimobject'), c = await go('window', '1200 x 1500', 'bimobject');
  t.assert('F3 door + BIMobject → the interior-doors category page; window + BIMobject → the home page',
    b.o.length === 1 && b.o[0][0] === 'https://www.bimobject.com/en/categories/doors/interior-doors' && c.o.length === 1 && c.o[0][0] === 'https://www.bimobject.com/en' && /query="window 1200 × 1500 mm"/.test(c.l || ''), JSON.stringify([b.o, c.o]));
  const d = await go('door', "Duplex' OR 1", 'nbs');
  t.assert('F5 a size that is not "w x h" is refused, nothing opened', d.o.length === 0 && /§PALETTE-FIND-REFUSE reason=size /.test(d.l || ''), (d.l || '').slice(0, 120));
  await sleep(500);
  console.log('§PL F4 provider requests=' + provReq.length + ' ' + JSON.stringify(provReq.slice(0, 3)));
  t.assert('F4 the page made 0 requests to any provider host', provReq.length === 0, provReq.length + ' requests');
  await pg.setOfflineMode(true); await sleep(400); const off = await pg.evaluate(() => getComputedStyle(document.getElementById('pal-find')).display);
  await pg.setOfflineMode(false); await sleep(400); const on = await pg.evaluate(() => getComputedStyle(document.getElementById('pal-find')).display);
  console.log('§PL F6 offline display=' + off + ' online display=' + on);
  t.assert('F6 offline → the row is hidden; online → shown', off === 'none' && on !== 'none', JSON.stringify({ off, on }));
}, { protocolTimeout: 180000 });
