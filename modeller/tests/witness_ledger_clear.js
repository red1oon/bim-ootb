#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-LEDGER-CLEAR (prompts/SPEC_DESIGNER_PARITY.md §9e.b). Read the log after every run; an exit code is not evidence.
 * ISSUE: "at 1920 px the cost ledger #s10-ledger covers #dim-param, #dim-wall-t and #dim-wall-h once drawn edits exist on an opened building:
 * a click on the field opens the ledger" (Part IV film take D, §TAKE_FIELD … covered at its centre by DIV#s10-ledger). The witnesses ran at 1280 px only.
 * Real page, real gestures: Open Duplex, Wall ▸ Rectangle (a drawn edit: the ledger shows), the Wall tool's typed fields, a drawn wall selected
 * (#dim-param). Each arm at 1920 × 1080 and at 1280 × 860. Every claim is a number off the DOM (elementFromPoint at a field's centre), never pixels.
 * A claim that judged nothing prints INCONCLUSIVE (= not passed).
 *   L0  not vacuous: the ledger is shown (display block, a non-empty box) at each size
 *   L1  Wall tool on: #dim-wall-t and #dim-wall-h (and every other shown field of #dim-row, counted) are each the element at their own centre (no
 *       other element over them), and the ledger is the element at its own centre (it is still readable and clickable)
 *   L2  a drawn wall selected: #dim-param is the element at its own centre, and so is the ledger
 *   L3  (1920 × 1080) an OPENED element nudged and selected: the Δ pin (#s8-delta-pin) shows too; the pin, the ledger and every shown field of #dim-row
 *       overlap nowhere and each is the element at its own centre
 *   L4  neither line lies over the left panel; both move to the edge when it is folded; a card (Keep it on this computer) stands over both
 *   L5  while that card is open neither line shows; both come back when it goes (on a short screen they lay half under it)
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_ledger_clear.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const inc = (t, name, why) => { console.log('§LC INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-LEDGER-CLEAR', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  const inject = () => pg.evaluate(() => {
    window.__lc = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      len() { return window.Bonsai.oplog._allGeom().length; },
      rows(n) { return window.Bonsai.oplog._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type })); },
      // the element at a field's centre: who it is, and whether it is the field (or inside it)
      at(id) { const e = document.getElementById(id); if (!e) return { id, missing: true }; const cs = getComputedStyle(e), r = e.getBoundingClientRect();
        if (cs.display === 'none' || r.width < 1 || r.height < 1) return { id, shown: false };
        const x = r.left + r.width / 2, y = r.top + r.height / 2, h = document.elementFromPoint(x, y);
        return { id, shown: true, rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)], hit: h ? (h.id ? h.tagName + '#' + h.id : h.tagName) : null, clear: !!h && (h === e || e.contains(h)) }; },
    };
  });
  await inject();
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const click = async (x, y) => { const p = await pg.evaluate((a, b) => window.__lc.px(a, b, 0), x, y); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.move(p[0] + 1, p[1]); await sleep(60); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const DW = () => pg.evaluate(() => window.DesignerWall ? { active: window.DesignerWall.active, tool: window.DesignerWall.tool, mode: window.DesignerWall.mode } : null);
  const toolOn = async () => { const s = await DW(); if (!(s && s.active && s.tool === 'wall')) { const m = t.slog.length; await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, m, 30000); } };
  const toolOff = async () => { const s = await DW(); if (s && s.active) { await t.clickSel('#b-' + s.tool); await sleep(200); } };
  const setMode = async (m) => { for (let i = 0; i < 6 && (await DW()).mode !== m; i++) { await t.clickSel('#b-wallmode'); await sleep(120); } return (await DW()).mode; };
  const ledgerShown = async (ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 20000)) { const a = await pg.evaluate(() => window.__lc.at('s10-ledger')); if (a.shown) return a; await sleep(250); } return pg.evaluate(() => window.__lc.at('s10-ledger')); };

  await pg.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 }); await sleep(300);
  await t.open('Duplex'); { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); } await t.foldSettled(0);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x) + 4, Math.floor(all.min.y)]; });
  await toolOn(); await setMode('rect'); await typeIn('#dim-wall-t', '0.25'); await typeIn('#dim-wall-h', '3');
  await pg.evaluate((x, y) => window.__lc.plan(x + 4, y + 3, 22), gx, gy);
  const n0 = await pg.evaluate(() => window.__lc.len()), m = t.slog.length;
  await click(gx, gy); await click(gx + 8, gy + 6);
  const wl = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (wl && / commit /.test(wl)) await t.foldSettled(m, 60000);
  const wall = ((await pg.evaluate(n => window.__lc.rows(n), n0)).find(r => r.op_type === 'GEOM_WALL') || {}).id;
  console.log('§LC walls ' + (wl || '(no line)').slice(0, 140) + ' first=' + wall);
  if (wall == null) { inc(t, 'SETUP', 'the rectangle did not commit'); return; }
  // an edit the ledger counts (take D nudged a drawn wall: M, →): the wall selected, M, ArrowRight = one GEOM_MOVE
  await toolOff(); await pg.evaluate(f => window.Bonsai.select(f), wall); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  { await blur(); const mm = t.slog.length; await pg.keyboard.press('m'); await sleep(300); await pg.keyboard.press('ArrowRight'); const lm = await waitLine(/^§MOVE commit /, mm, 30000); if (lm) await t.foldSettled(mm, 60000); await pg.keyboard.press('Escape'); await sleep(300);
    console.log('§LC nudge ' + (lm || '(no move line)').slice(0, 120)); }

  for (const [W, H] of [[1920, 1080], [1280, 860]]) {
    const tag = W + '×' + H;
    await pg.setViewport({ width: W, height: H, deviceScaleFactor: 1 }); await sleep(600);
    // L1: the Wall tool's own typed fields
    await toolOn(); await setMode('rect'); await sleep(300);
    const led1 = await ledgerShown(), f1 = await pg.evaluate(() => ['dim-wall-t', 'dim-wall-h'].map(id => window.__lc.at(id))), l1 = await pg.evaluate(() => window.__lc.at('s10-ledger'));
    // every OTHER shown field of the dimension row too (the level list, the type list …): judged, the count printed
    const rest1 = await pg.evaluate(() => Array.from(document.getElementById('dim-row').children).filter(e => e.id && e.id !== 'dim-wall-t' && e.id !== 'dim-wall-h').map(e => window.__lc.at(e.id)).filter(a => a.shown));
    console.log('§LC ' + tag + ' L1 other shown fields=' + rest1.length + ' covered=' + JSON.stringify(rest1.filter(a => !a.clear).map(a => a.id + '→' + a.hit)));
    console.log('§LC ' + tag + ' L1 ledger=' + JSON.stringify(led1) + ' fields=' + JSON.stringify(f1) + ' ledgerNow=' + JSON.stringify(l1) + ' ledgerText=' + JSON.stringify(await pg.evaluate(() => (document.getElementById('s10-ledger') || {}).textContent || '')).slice(0, 120));
    if (!led1.shown) inc(t, 'L0 ' + tag, 'the ledger is not shown after a drawn edit: nothing to judge');
    else t.assert('L0 ' + tag + ' the ledger is shown after a drawn edit', true, JSON.stringify(led1.rect));
    if (!f1.every(f => f.shown)) inc(t, 'L1 ' + tag, 'the Wall tool fields are not shown: ' + JSON.stringify(f1));
    else t.assert('L1 ' + tag + ' Wall tool on: #dim-wall-t and #dim-wall-h are each the element at their own centre, and so is the ledger', f1.every(f => f.clear) && rest1.every(a => a.clear) && l1.clear, JSON.stringify(f1.map(f => f.id + '→' + f.hit)) + ' + ' + rest1.length + ' other fields, covered ' + rest1.filter(a => !a.clear).length + '; ledger→' + l1.hit);
    await toolOff();
    // L2: a drawn wall selected → #dim-param
    await pg.evaluate(f => window.Bonsai.select(f), wall); await sleep(500); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
    const p2 = await pg.evaluate(() => window.__lc.at('dim-param')), l2 = await pg.evaluate(() => window.__lc.at('s10-ledger'));
    const pin2 = await pg.evaluate(() => window.__lc.at('s8-delta-pin'));
    console.log('§LC ' + tag + ' L2 dim-param=' + JSON.stringify(p2) + ' ledger=' + JSON.stringify(l2) + ' pin=' + JSON.stringify(pin2) + ' placed=' + JSON.stringify(t.slog.filter(l => /^§S10-LEDGER placed /.test(l)).slice(-1)));
    if (!p2.shown || !l2.shown) inc(t, 'L2 ' + tag, 'the field or the ledger is not shown: ' + JSON.stringify({ p2, l2 }));
    else t.assert('L2 ' + tag + ' a drawn wall selected: #dim-param is the element at its own centre, and so is the ledger', p2.clear && l2.clear, 'dim-param→' + p2.hit + ' ledger→' + l2.hit);
    await pg.evaluate(() => window.Bonsai.select && window.Bonsai.select(null)); await sleep(200);
  }
  // L3: an OPENED element of the building edited and selected → the Δ pin shows too: the pin, the ledger and the shown fields overlap nowhere
  await pg.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 }); await sleep(600);
  const pk = await t.pick();
  if (!pk) inc(t, 'L3', 'no element of the building picked');
  else {
    await blur(); const mm = t.slog.length; await pg.keyboard.press('m'); await sleep(300); await pg.keyboard.press('ArrowRight'); const lm = await waitLine(/^§MOVE commit /, mm, 30000); if (lm) await t.foldSettled(mm, 60000); await pg.keyboard.press('Escape'); await sleep(300);
    await pg.evaluate(f => window.Bonsai.select(f), pk.fid); await sleep(1500);
    const S = await pg.evaluate(() => { const ids = ['s8-delta-pin', 's10-ledger'].concat(Array.from(document.getElementById('dim-row').children).map(e => e.id).filter(Boolean));
      return ids.map(id => window.__lc.at(id)).filter(a => a.shown); });
    const ov = []; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const a = S[i].rect, b = S[j].rect; if (a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]) ov.push(S[i].id + '×' + S[j].id); }
    const pin = S.find(a => a.id === 's8-delta-pin'), led = S.find(a => a.id === 's10-ledger');
    console.log('§LC 1920×1080 L3 moved #' + pk.fid + ' ' + (lm || '(no move line)').slice(0, 80) + ' shown=' + JSON.stringify(S.map(a => [a.id, a.rect, a.hit])) + ' overlaps=' + JSON.stringify(ov) + ' stack=' + JSON.stringify(t.slog.filter(l => /^§STACK-BOTTOM /.test(l)).slice(-3)));
    if (!pin || !led) inc(t, 'L3', 'the Δ pin or the ledger is not shown after editing an opened element: ' + JSON.stringify({ pin: !!pin, ledger: !!led }));
    else t.assert('L3 1920×1080 an opened element edited + selected: the Δ pin, the ledger and the ' + (S.length - 2) + ' shown field(s) overlap nowhere, each the element at its own centre', ov.length === 0 && S.every(a => a.clear), 'overlaps=' + JSON.stringify(ov) + ' covered=' + JSON.stringify(S.filter(a => !a.clear).map(a => a.id + '→' + a.hit)));
    // L4: neither line lies over the left panel, both follow it when it is folded, and a card stands over both
    const box = () => pg.evaluate(() => { const q = id => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; }; return { panel: q('bonsai-outliner'), pin: q('s8-delta-pin'), led: q('s10-ledger') }; }), open = await box();
    await pg.evaluate(() => document.body.classList.add('ol-collapsed')); await sleep(400); const fold = await box(); await pg.evaluate(() => document.body.classList.remove('ol-collapsed')); await sleep(400);
    await pg.setViewport({ width: 1280, height: 560, deviceScaleFactor: 1 }); await sleep(500); const card = await pg.evaluate(async () => { (await window.Bonsai.firstStep()).keepCard(); await new Promise(r => setTimeout(r, 300)); return [...document.querySelectorAll('#keep-card [data-go]')].map(b => { const r = b.getBoundingClientRect(), n = []; for (const x of [.1, .5, .9]) for (const y of [.15, .5, .85]) { const h = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y); if (!b.contains(h)) n.push(h && (h.id || h.tagName)); } return n; }); }), off = await pg.evaluate(() => { const v = () => ['s8-delta-pin', 's10-ledger'].map(i => getComputedStyle(document.getElementById(i)).visibility), a = v(); document.getElementById('keep-card').remove(); return [a, v()]; });
    t.assert('L5 while the card is open neither line shows; both are back when it goes', JSON.stringify(off) === '[["hidden","hidden"],["visible","visible"]]', JSON.stringify(off));
    t.assert('L4 the two lines stand beside the left panel, follow it when it is folded, and never over a card', open.pin[0] >= open.panel[1] && open.led[0] >= open.panel[1] && fold.pin[0] < 20 && fold.led[0] < 20 && card.length === 3 && card.every(c => !c.length), JSON.stringify({ open, fold, over_the_card: card }));
  }
}, { protocolTimeout: 300000 });
