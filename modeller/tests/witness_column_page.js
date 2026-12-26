#!/usr/bin/env node
// PROVES: modeller/designer_wall.js the Column tool by clicks and keys
/**
 * # ⚠ DO NOT REMOVE — W-COLUMN-PAGE (prompts/SPEC_DESIGNER_PARITY.md §2d; the maths: witness_column.js). Read the log after every run.
 * ISSUE: a column tool proven through its functions may still be unreachable, or miss the click, the R key or the level list, in the real page.
 * Headless page, real buttons, fields and clicks. P1 an empty model: Column, a typed section and height, R, a click · P2 no level and no height: refused · P3 the Garage opened: Palette, Add, a click
 * on a section, a storey of the model chosen, a click: a column of that section up to the next storey · P4 Ctrl+Z takes the gesture back.
 */
'use strict';
// two pages side by side: PART=typed (P1, P2) and PART=palette (P3, P4)
const PART = process.env.PART;
if (!PART) { const cp = require('child_process'); let bad = 0; Promise.all(['typed', 'palette'].map(p => new Promise(r => cp.execFile(process.execPath, [__filename], { env: Object.assign({}, process.env, { PART: p }), maxBuffer: 1 << 27, timeout: 600000 }, (e, o, x) => { console.log(o + x); if (e) bad = 1; r(); })))).then(() => process.exit(bad)); return; }
const { runE2E } = require('./e2e_harness');
runE2E('W-COLUMN-PAGE-' + PART.toUpperCase(), async (t) => {
  const pg = t.pg, sleep = t.sleep, ok = (a, b, r) => Math.abs(a - b) <= (r || 1e-4) * Math.max(1, Math.abs(b));
  const line = async (re, m, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(m).find(x => re.test(x)); if (l) return l; await sleep(100); } return null; };
  if (PART === 'palette') { await t.open('HospitalGarage'); await pg.waitForFunction(() => !!window.__dwGeoBuf && window.Bonsai.group().children.length > 300, { timeout: 120000, polling: 300 }); await sleep(3000); }
  await pg.evaluate(() => { window.__c = {
    plan(x, y, z, h) { const c = window.A.camera, k = window.A.controls; c.up.set(0, 1, 0); c.position.set(x, y, z + h); k.target.set(x, y, z); k.update(); c.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
    px(x, y, z) { const v = new window.THREE.Vector3(x, y, z).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
    n() { return window.Bonsai.oplog.length; }, rows(n) { return window.Bonsai.oplog._geomOps().slice(n).map(o => ({ id: o.id, t: o.op_type, p: o.parameters })); },
    box(f) { const m = window.Bonsai.meshFor(f); if (!m) return null; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; } }; });
  const type = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v) await pg.keyboard.type(v); await pg.evaluate(() => document.activeElement.blur()); };
  // the first solid starts the geometry kernel: 0.4 s, but 20 to 35 s seen on a loaded machine, so a click is given 120 s
  const at = async (x, y, z) => { const m = t.slog.length, n = await pg.evaluate(() => window.__c.n()), p = await pg.evaluate((a, b, c) => window.__c.px(a, b, c), x, y, z); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.down(); await sleep(40); await pg.mouse.up();
    const l = await line(/^§COLUMN commit |^§COLUMN-REFUSE /, m, 120000); if (l && / commit /.test(l)) await t.foldSettled(m, 60000); return { l: l || '(no line)', rows: await pg.evaluate(k => window.__c.rows(k), n) }; };
  let m = t.slog.length; if (!await pg.$('#b-column')) { t.assert('P1 the Column button', false, 'there is none (main)'); return; }
  if (PART === 'typed') {
  await t.clickSel('#b-column'); await line(/^§COLUMN tool on/, m); await sleep(500); await pg.evaluate(() => window.__c.plan(3, 2, 0, 16)); await type('#dim-col-sec', '0.3x0.5');
  const r2 = await at(3, 2, 0); t.assert('P2 no height and no level: refused, nothing written', /reason=no-height/.test(r2.l) && r2.rows.length === 0, r2.l.slice(0, 160));
  await type('#dim-wall-h', '3'); await pg.keyboard.press('r'); const r1 = await at(3, 2, 0), c1 = r1.rows[0], b1 = c1 ? await pg.evaluate(f => window.__c.box(f), c1.id) : null;
  t.assert('P1 typed 0.3x0.5, h 3, R, a click: one column, turned, 3 m high, at the click', r1.rows.length === 1 && c1.t === 'GEOM_COLUMN' && b1 && ok(b1[1] - b1[0], 0.5) && ok(b1[3] - b1[2], 0.3) && ok(b1[5] - b1[4], 3) && Math.abs((b1[0] + b1[1]) / 2 - 3) < 0.06 && Math.abs((b1[2] + b1[3]) / 2 - 2) < 0.06, r1.l.slice(0, 200) + ' box=' + JSON.stringify(b1 && b1.map(v => +v.toFixed(3))));
  return; }
  const step = s => console.log('  step ' + s + ' ' + Math.round(process.uptime()) + ' s'); step('opened');
  m = t.slog.length; await pg.click('#b-palette'); await line(/^§PALETTE panel open/, m); m = t.slog.length; await pg.click('#pal-add'); const add = await line(/^§PALETTE-ADD /, m, 60000);
  const key = await pg.evaluate(() => { const e = window.DesignerPalette.cached('IfcColumnType').find(x => /24 x 24/.test(x.name)); return e ? e.key : null; }); if (!key) { t.assert('P3 the Garage lists its 24 x 24 column', false, (add || '').slice(0, 300)); return; }
  await pg.evaluate(k => document.querySelector('.pal-row[data-key="' + k + '"]').scrollIntoView(), key); await sleep(200); m = t.slog.length; await pg.click('.pal-row[data-key="' + key + '"]'); step('armed ' + !!await line(/type=(pal:)?\S+ \(from the palette\)/, m));
  step('picked');
  const lv = await pg.evaluate(() => { const L = window.DesignerWall._levelChoices().model, i = L.findIndex((x, j) => L[j + 1] && L[j + 1].z - x.z > 2); return i < 0 ? null : { v: 'm:' + L[i].guid, z: L[i].z, top: L[i + 1].z, name: L[i].name }; }); if (!lv) { t.assert('P3 the Garage states two storeys', false, 'none'); return; }
  await pg.select('#dim-level', lv.v); await sleep(200); const q = await pg.evaluate(() => { const b = new window.THREE.Box3().setFromObject(window.Bonsai.group()); return [b.max.x + 6, b.max.y + 6]; }); await pg.evaluate((x, y, z) => window.__c.plan(x, y, z, 16), q[0], q[1], lv.z); await sleep(200);
  step('framed');
  const n3 = await pg.evaluate(() => window.__c.n()), r3 = await at(q[0], q[1], lv.z), c3 = r3.rows.find(r => r.t === 'GEOM_COLUMN'), b3 = c3 ? await pg.evaluate(f => window.__c.box(f), c3.id) : null;
  t.assert('P3 a section picked in the Palette, a storey, a click: 0.6096 square, from that storey up to the next', b3 && ok(b3[1] - b3[0], 0.6096, 1e-3) && ok(b3[3] - b3[2], 0.6096, 1e-3) && ok(b3[4], lv.z) && ok(b3[5], lv.top) && c3.p.level != null && c3.p.top && c3.p.typeRef != null, r3.l.slice(0, 260) + ' storey ' + lv.name + ' z=' + lv.z.toFixed(3) + ' next=' + lv.top.toFixed(3) + ' rows=' + r3.rows.map(r => r.t));
  m = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await sleep(1500); const n4 = await pg.evaluate(() => window.Bonsai.oplog.cursor); t.assert('P4 one Ctrl+Z takes it all back', c3 && n4 === n3 && await pg.evaluate(f => !window.__c.box(f), c3.id), 'cursor=' + n4 + ' before=' + n3);
}, { protocolTimeout: 600000 });
