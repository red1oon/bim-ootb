#!/usr/bin/env node
// SPDX-License-Identifier: MIT
/**
 * # ⚠ DO NOT REMOVE — W-SCHEDULE-EDIT (prompts/SPEC_DESIGNER_PARITY.md §9d). Read the log after every run; an exit code is not evidence.
 * ISSUE: "there is no schedule: sizes can only be read and changed one selected element at a time".
 * Real page, real gestures (Open Duplex, Wall tool with two new types, Copy into wall, #b-schedule, typing in the table's cells + Enter, the type
 * dropdown, the #dim-param / #dim-retype fields, Ctrl+Z). Every claim is a number off app state (op rows, mesh boxes / hashes, the table's own
 * cells), never pixels. A claim that judged nothing prints INCONCLUSIVE (= not passed).
 *   E1  the panel lists every door / window (a placed component with its own mesh) and drawn wall: its row count = the op-log's count by rule
 *       (RED on main: no #b-schedule)
 *   E2  on door D: w=<w+0.1> typed in #dim-param → row R1; Ctrl+Z; the same value in the schedule's w cell → row R2: same op_type, parameters
 *       byte-identical (JSON); the door's mesh after R2 = after R1 (position hash)
 *   E3  the w cell then reads the door's measured overall width (≤1e-4); a wall's h cell = 3.4 → its mesh top = 3.4 (≤1e-6)
 *   E4  Ctrl+Z after the cell edit → the wall's mesh byte-identical to before, its h cell back to the old value
 *   E5  w=0.1 in D's cell → §PARAM-REFUSE reason=family-too-small (the field's line), 0 rows, the cell shows the old value
 *   E6  the type cell of a wall → ONE GEOM_RETYPE row, parameters byte-identical to #dim-retype's on the same wall (#dim-retype first, Ctrl+Z, then the cell)
 *   E7  the open panel never covers a toolbar button (each visible #bar button is the element at its own centre), and its × closes it (found by
 *       W-DESIGNER-CHAIN PART=4: the table sat over the Schedule and Section buttons, so the click meant to close it selected a row)
 * usage: flock <lock> timeout 1500 node modeller/tests/witness_schedule_edit.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const inc = (t, name, why) => { console.log('§SE INCONCLUSIVE ' + name + ' — ' + why); t.assert(name + ' INCONCLUSIVE', false, why); };

runE2E('W-SCHEDULE-EDIT', async (t) => {
  const pg = t.pg, sleep = t.sleep;
  await pg.evaluate(() => {
    window.__se = {
      plan(cx, cy, h) { const cam = window.A.camera, ctl = window.A.controls; cam.up.set(0, 1, 0); cam.position.set(cx, cy, h); ctl.target.set(cx, cy, 0); ctl.update(); cam.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
      px(x, y, z) { const v = new window.THREE.Vector3(x, y, z || 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
      mesh(f) { return window.Bonsai.group().children.find(o => o.isMesh && o.userData.featureId === f) || null; },
      box(f) { const m = this.mesh(f); if (!m) return null; const b = new window.THREE.Box3().setFromObject(m); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; },
      hash(f) { const m = this.mesh(f); if (!m) return null; const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length); let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16) + ':' + p.count; },
      rows(n) { const O = window.Bonsai.oplog; return O._allGeom().slice(n).map(o => ({ id: o.id, op_type: o.op_type, undone: !!o.undone, p: o.p || o.parameters })); },
      len() { return window.Bonsai.oplog._allGeom().length; },
      // the rule count: active GEOM_WALL + GEOM_INSERT IfcDoor / IfcWindow with its own real mesh
      ruleCount() { return window.Bonsai.oplog._geomOps().filter(o => o.op_type === 'GEOM_WALL' || (o.op_type === 'GEOM_INSERT' && o.parameters && o.parameters.realGeomHash && !o.parameters.anchorOnly && /^(IfcDoor|IfcWindow)$/.test(o.parameters.ifc_class))).length; },
      tableRows() { const p = document.getElementById('sched-panel'); return p && p.style.display !== 'none' ? p.querySelectorAll('tr[data-fid]').length : -1; },
      cell(f, k) { const i = document.querySelector('#sched-panel tr[data-fid="' + f + '"] input[data-k="' + k + '"]'); return i ? i.value : null; },
    };
  });
  const blur = () => pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
  const typeIn = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v !== '') await pg.keyboard.type(String(v)); await blur(); };
  const waitLine = async (re, mark, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(mark).find(x => re.test(x)); if (l) return l; await sleep(150); } return null; };
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__se.px(a, b, c), x, y, z || 0); await pg.mouse.move(p[0], p[1]); await sleep(50); await pg.mouse.down(); await sleep(30); await pg.mouse.up(); await sleep(250); };
  const undo = async () => { await blur(); const m = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control'); await waitLine(/§OPLOG (undo|setUndone)/, m, 30000); await t.foldSettled(m, 90000); };
  const select = async (f) => { await pg.evaluate(x => window.Bonsai.select(x), f); await sleep(400); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle(); };
  const field = async (text) => { const n0 = await pg.evaluate(() => window.__se.len()), m = t.slog.length;
    await pg.waitForFunction(() => { const e = document.getElementById('dim-param'); return e && e.style.display !== 'none'; }, { timeout: 30000 }).catch(() => {});
    await typeIn('#dim-param', ''); await pg.click('#dim-param'); await pg.keyboard.type(text); await pg.keyboard.press('Enter');
    const l = await waitLine(/^§PARAM commit |^§PARAM-REFUSE /, m, 60000); if (l && /commit/.test(l)) await t.foldSettled(m, 90000); await blur(); return { line: l, rows: await pg.evaluate(n => window.__se.rows(n), n0) }; };
  const cellEdit = async (f, k, v) => { const n0 = await pg.evaluate(() => window.__se.len()), m = t.slog.length, sel = '#sched-panel tr[data-fid="' + f + '"] input[data-k="' + k + '"]';
    if (!(await pg.$(sel))) return { line: null, rows: [], missing: true };
    await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); await pg.keyboard.type(String(v)); await pg.keyboard.press('Enter');
    const l = await waitLine(/^§PARAM commit |^§PARAM-REFUSE /, m, 60000); if (l && /commit/.test(l)) await t.foldSettled(m, 90000); await sleep(300); return { line: l, rows: await pg.evaluate(n => window.__se.rows(n), n0), sline: t.slog.slice(m).find(x => /^§SCHEDULE cell /.test(x)) }; };

  // ═════ setup: Duplex; a typed rectangle "Ext 250" + one wall "Int 100"; a Duplex door copied into the south wall ═════
  await t.open('Duplex'); { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !t.slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); } await t.foldSettled(0);
  const [gx, gy] = await pg.evaluate(() => { const all = new window.THREE.Box3(); for (const m of window.Bonsai.group().children) if (m.isMesh && !m.userData.anchor) { const b = new window.THREE.Box3().setFromObject(m); if (isFinite(b.min.x)) all.union(b); } return [Math.ceil(all.max.x) + 4, Math.floor(all.min.y)]; });
  const drawTyped = async (mode, name, layers, pts) => {
    await t.clickSel('#b-wall'); await waitLine(/§WALL tool on/, 0, 30000);
    for (let i = 0; i < 6 && await pg.evaluate(() => window.DesignerWall.mode) !== mode; i++) { await t.clickSel('#b-wallmode'); await sleep(120); }
    await pg.waitForFunction(() => { const e = document.getElementById('dim-wall-type'); return e && Array.from(e.options).some(o => o.value === 'new'); }, { timeout: 30000 }).catch(() => {});
    await pg.select('#dim-wall-type', 'new'); await sleep(150); await typeIn('#dim-wall-tname', name); await typeIn('#dim-wall-layers', layers); await typeIn('#dim-wall-h', '3');
    await pg.evaluate((x, y) => window.__se.plan(x + 5, y + 4, 26), gx, gy);
    const n0 = await pg.evaluate(() => window.__se.len()), m = t.slog.length; for (const p of pts) await click(p[0], p[1]);
    const l = await waitLine(/^§WALL commit |^§WALL-REFUSE /, m, 30000); if (l && / commit /.test(l)) await t.foldSettled(m, 60000);
    await t.clickSel('#b-wall'); await sleep(200);
    return (await pg.evaluate(n => window.__se.rows(n), n0)).filter(r => r.op_type === 'GEOM_WALL');
  };
  const W = await drawTyped('rect', 'Ext 250', '0.1, 0.05, 0.1', [[gx, gy], [gx + 8, gy + 6]]);
  const W2 = await drawTyped('line', 'Int 100', '0.1', [[gx, gy + 9], [gx + 6, gy + 9]]);
  const south = W.find(w => w.p.axis.line.every(q => Math.abs(q[1] - gy) < 0.5)), north = W.find(w => w.p.axis.line.every(q => Math.abs(q[1] - gy - 6) < 0.5));
  const srcDoor = await pg.evaluate(() => { const ops = window.Bonsai.oplog._geomOps(), byId = new Map(ops.map(o => [o.id, o]));
    const c = ops.filter(o => o.op_type === 'GEOM_CUT' && o.parameters && o.parameters.slide && o.parameters.slide.fillingFid != null).map(o => byId.get(o.parameters.slide.fillingFid)).find(fo => fo && fo.parameters.ifc_class === 'IfcDoor' && fo.parameters.realGeomHash); return c ? c.id : null; });
  await select(srcDoor); await t.clickSel('#b-insopen'); await sleep(300); if (await pg.evaluate(() => !!window.__flyLive)) await t.flySettle();
  await pg.evaluate((x, y) => window.__se.plan(x + 5, y + 4, 26), gx, gy);
  let n0 = await pg.evaluate(() => window.__se.len()), m = t.slog.length;
  { const p = await pg.evaluate((x, y) => window.__se.px(x, y, 3), gx + 3, gy); await pg.mouse.click(p[0], p[1]); }
  const il = await waitLine(/§INSOPEN commit |§INSOPEN REFUSED/, m, 30000); if (il && /commit/.test(il)) await t.foldSettled(m, 60000); await pg.keyboard.press('Escape'); await sleep(200);
  const D = ((await pg.evaluate(n => window.__se.rows(n), n0)).find(r => r.op_type === 'GEOM_INSERT') || {}).id;
  console.log('§SE setup walls=' + W.map(w => w.id) + ' int=' + W2.map(w => w.id) + ' south=' + (south && south.id) + ' north=' + (north && north.id) + ' door ' + (il || '(no line)').slice(0, 120) + ' D=' + D);
  if (W.length !== 4 || W2.length !== 1 || D == null || !north) { inc(t, 'SETUP', 'walls / door not in place'); return; }

  // ═════ E1 ═════
  const hasBtn = await pg.evaluate(() => !!document.getElementById('b-schedule'));
  if (!hasBtn) { t.assert('E1 the schedule lists every door / window / drawn wall', false, 'no #b-schedule on this page (main before §9d)'); return; }
  m = t.slog.length; await t.clickSel('#b-schedule'); const ls = await waitLine(/^§SCHEDULE rows=/, m, 30000);
  const rc = await pg.evaluate(() => window.__se.ruleCount()), tr = await pg.evaluate(() => window.__se.tableRows());
  console.log('§SE E1 ' + (ls || '(no line)') + ' table=' + tr + ' rule=' + rc);
  t.assert('E1 the panel lists every door / window (own mesh) and drawn wall: ' + rc + ' by rule', tr === rc && rc > 0, JSON.stringify({ tr, rc }));

  // ═════ E2 byte-identical rows ═════
  const w0 = await pg.evaluate(f => { const b = window.__se.box(f); return Math.max(b[3] - b[0], b[4] - b[1]); }, D), WV = Math.round((w0 + 0.1) * 1e4) / 1e4;
  const hD0 = await pg.evaluate(f => window.__se.hash(f), D);
  await select(D); const r1 = await field('w=' + WV); const hD1 = await pg.evaluate(f => window.__se.hash(f), D); await undo();
  const hDu = await pg.evaluate(f => window.__se.hash(f), D);
  const r2 = await cellEdit(D, 'w', WV); const hD2 = await pg.evaluate(f => window.__se.hash(f), D);
  const R1 = r1.rows.find(r => r.op_type === "GEOM_PARAM"), R2 = r2.rows.find(r => r.op_type === 'GEOM_PARAM');
  console.log('§SE E2 field ' + (r1.line || '(no line)').slice(0, 160) + ' R1=' + JSON.stringify(R1 && R1.p) + ' | cell ' + (r2.sline || '') + ' ' + (r2.line || '(no line)').slice(0, 160) + ' R2=' + JSON.stringify(R2 && R2.p) + ' hashes ' + [hD0, hD1, hDu, hD2].join(' '));
  t.assert('E2 the w cell writes the SAME row as #dim-param: GEOM_PARAM parameters byte-identical; the door after the cell = after the field (hash)',
    !!R1 && !!R2 && R1.op_type === R2.op_type && JSON.stringify(R1.p) === JSON.stringify(R2.p) && hD2 === hD1 && hDu === hD0 && hD1 !== hD0 && r2.rows.length === 1, JSON.stringify({ R1: R1 && R1.p, R2: R2 && R2.p, hD0, hD1, hD2 }));

  // ═════ E3 the model changed, read back ═════
  const wNow = await pg.evaluate(f => { const b = window.__se.box(f); return Math.max(b[3] - b[0], b[4] - b[1]); }, D), cw = +(await pg.evaluate(f => window.__se.cell(f, 'w'), D));
  const hN0 = await pg.evaluate(f => window.__se.hash(f), north.id), h0cell = await pg.evaluate(f => window.__se.cell(f, 'h'), north.id);
  const r3 = await cellEdit(north.id, 'h', 3.4); const top = await pg.evaluate(f => window.__se.box(f)[5], north.id);
  console.log('§SE E3 door w measured=' + wNow.toFixed(6) + ' cell=' + cw + ' | wall h cell ' + h0cell + ' → 3.4 ' + (r3.line || '(no line)').slice(0, 140) + ' top=' + top);
  t.assert('E3 the w cell reads the door\'s measured width (≤1e-4); the wall\'s h cell = 3.4 → its mesh top = 3.4 (≤1e-6)', Math.abs(cw - wNow) <= 1e-4 && Math.abs(wNow - WV) <= 1e-4 && r3.rows.length === 1 && Math.abs(top - 3.4) <= 1e-6, JSON.stringify({ cw, wNow, top }));

  // ═════ E4 undo ═════
  await undo(); await sleep(300);
  const hNu = await pg.evaluate(f => window.__se.hash(f), north.id), hcell = await pg.evaluate(f => window.__se.cell(f, 'h'), north.id);
  console.log('§SE E4 wall hash ' + hN0 + ' → undo ' + hNu + ' h cell ' + hcell + ' (was ' + h0cell + ')');
  t.assert('E4 Ctrl+Z after the cell edit → the wall byte-identical to before, its h cell back to ' + h0cell, hNu === hN0 && hcell === h0cell, JSON.stringify({ hN0, hNu, hcell }));

  // ═════ E5 refusal ═════
  const before5 = await pg.evaluate(f => window.__se.cell(f, 'w'), D), r5 = await cellEdit(D, 'w', 0.1), after5 = await pg.evaluate(f => window.__se.cell(f, 'w'), D);
  console.log('§SE E5 ' + (r5.line || '(no line)').slice(0, 220) + ' rows=' + r5.rows.length + ' cell ' + before5 + ' → ' + after5);
  t.assert('E5 w=0.1 in the cell → the field\'s own refusal (§PARAM-REFUSE reason=family-too-small), 0 rows, the cell shows the old value',
    !!r5.line && /^§PARAM-REFUSE reason=family-too-small /.test(r5.line) && r5.rows.length === 0 && after5 === before5, JSON.stringify({ line: (r5.line || '').slice(0, 100), rows: r5.rows.length, before5, after5 }));

  // ═════ E6 the type cell = #dim-retype ═════
  const intKey = W2[0].p.typeRef;
  await select(north.id); await pg.waitForFunction(() => { const e = document.getElementById('dim-retype'); return e && e.style.display !== 'none' && e.options.length > 1; }, { timeout: 30000 }).catch(() => {});
  n0 = await pg.evaluate(() => window.__se.len()); m = t.slog.length;
  await pg.select('#dim-retype', String(intKey)); const l6a = await waitLine(/^§TYPE-RETYPE |^§TYPE-REFUSE /, m, 30000); await t.foldSettled(m, 90000);
  const RA = (await pg.evaluate(n => window.__se.rows(n), n0)).find(r => r.op_type === 'GEOM_RETYPE'); await undo();
  n0 = await pg.evaluate(() => window.__se.len()); m = t.slog.length;
  const tsel = '#sched-panel tr[data-fid="' + north.id + '"] select[data-sch="type"]';
  if (await pg.$(tsel)) await pg.select(tsel, String(intKey));
  const l6b = await waitLine(/^§TYPE-RETYPE |^§TYPE-REFUSE /, m, 30000); await t.foldSettled(m, 90000);
  const rowsB = await pg.evaluate(n => window.__se.rows(n), n0), RB = rowsB.find(r => r.op_type === 'GEOM_RETYPE');
  console.log('§SE E6 field ' + (l6a || '(no line)').slice(0, 140) + ' RA=' + JSON.stringify(RA && RA.p) + ' | cell ' + (l6b || '(no line)').slice(0, 140) + ' RB=' + JSON.stringify(RB && RB.p) + ' rows=' + rowsB.length);
  t.assert('E6 the type cell writes the SAME GEOM_RETYPE row as #dim-retype (parameters byte-identical), one row', !!RA && !!RB && JSON.stringify(RA.p) === JSON.stringify(RB.p) && rowsB.length === 1, JSON.stringify({ RA: RA && RA.p, RB: RB && RB.p, n: rowsB.length }));
  // ═════ E7 the panel leaves the toolbar free; × closes it ═════
  // judged at 1280 and 960 px: the toolbar is a top row plus a rail down the right edge; the old panel (right 14 px) lay over the rail
  for (const W of [1280, 960]) { await pg.setViewport({ width: W, height: 860 }); await sleep(500);
    const open = await pg.evaluate(() => { const p = document.getElementById('sched-panel'); return !!p && p.style.display !== 'none'; });
    if (!open) { m = t.slog.length; await t.clickSel('#b-schedule'); await waitLine(/^§SCHEDULE rows=/, m, 30000); }
    await pg.evaluate(() => window.dispatchEvent(new Event('resize'))); await sleep(200);
    const covR = await pg.evaluate(() => { const out = []; let n = 0; for (const b of document.querySelectorAll('#bar button')) { const r = b.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(b).display === 'none') continue;
      n++; const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(e && (e === b || b.contains(e)))) out.push(b.id + '→' + (e ? e.tagName + (e.id ? '#' + e.id : '') : 'none')); } return { out, n }; }), cov = covR.out, judged = covR.n;
    const x = await pg.$('#sched-panel button[data-sch="close"]'); if (x) await x.click(); await sleep(300);
    const shut = await pg.evaluate(() => { const p = document.getElementById('sched-panel'); return !p || p.style.display === 'none'; });
    console.log('§SE E7 width=' + W + ' buttons judged=' + judged + ' covered=' + JSON.stringify(cov.slice(0, 6)) + ' (' + cov.length + ') close button=' + !!x + ' closed=' + shut);
    t.assert('E7 at ' + W + ' px the open schedule covers no toolbar button, and its × closes it', judged > 0 && cov.length === 0 && !!x && shut, JSON.stringify({ judged, covered: cov.slice(0, 6), x: !!x, shut })); }
  await pg.setViewport({ width: 1280, height: 860 });
}, { protocolTimeout: 900000 });
