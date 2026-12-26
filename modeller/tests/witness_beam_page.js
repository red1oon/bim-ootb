#!/usr/bin/env node
// PROVES: modeller/designer_wall.js the Beam tool by clicks
/**
 * # ⚠ DO NOT REMOVE — W-BEAM-PAGE (prompts/SPEC_DESIGNER_PARITY.md §2d D; the maths: witness_beam.js). Read the log after every run.
 * ISSUE: a beam tool proven through its functions may still be unreachable, or miss the clicks, the column snap or the level list, in the real page.
 * Headless page, real buttons, fields and clicks. P1 an empty model: Beam, a typed section, two clicks · P2 the Garage opened: Palette, Add, a click on a beam section, a storey, a click beside each of two
 * columns: one beam between their centres, its top at that storey · P3 Ctrl+Z takes it back.
 */
'use strict';
// two pages side by side: PART=typed (P1) and PART=palette (P2, P3)
const PART = process.env.PART;
if (!PART) { const cp = require('child_process'); let bad = 0; Promise.all(['typed', 'palette'].map(p => new Promise(r => cp.execFile(process.execPath, [__filename], { env: Object.assign({}, process.env, { PART: p }), maxBuffer: 1 << 27, timeout: 600000 }, (e, o, x) => { console.log(o + x); if (e) bad = 1; r(); })))).then(() => process.exit(bad)); return; }
const { runE2E } = require('./e2e_harness');
runE2E('W-BEAM-PAGE-' + PART.toUpperCase(), async (t) => {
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
    const l = await line(/^§BEAM commit |^§BEAM-REFUSE /, m, 120000); if (l && / commit /.test(l)) await t.foldSettled(m, 60000); return { l: l || '(no line)', rows: await pg.evaluate(k => window.__c.rows(k), n) }; };
  let m = t.slog.length; if (!await pg.$('#b-column')) { t.assert('P1 the Column button', false, 'there is none (main)'); return; }
  const click = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__c.px(a, b, c), x, y, z); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.down(); await sleep(40); await pg.mouse.up(); await sleep(150); };
  if (PART === 'typed') {
    await t.clickSel('#b-beam'); await line(/^§BEAM tool on/, m); await sleep(500); await pg.evaluate(() => window.__c.plan(3, 2, 0, 16)); await type('#dim-col-sec', '0.3x0.5'); await type('#dim-slab-off', '3');
    await click(1, 2, 0); const r = await at(5, 2, 0), c = r.rows[0], b = c ? await pg.evaluate(f => window.__c.box(f), c.id) : null;
    t.assert('P1 typed 0.3x0.5, top 3 m up, two clicks: one beam, 0.3 wide, 0.5 deep, between them', r.rows.length === 1 && c.t === 'GEOM_BEAM' && b && Math.abs(b[1] - b[0] - 4) < 0.11 && ok(b[3] - b[2], 0.3) && ok(b[4], 2.5) && ok(b[5], 3) && Math.abs((b[2] + b[3]) / 2 - 2) < 0.06, r.l.slice(0, 200) + ' box=' + JSON.stringify(b && b.map(v => +v.toFixed(3))));
    return; }
  m = t.slog.length; await pg.click('#b-palette'); await line(/^§PALETTE panel open/, m); m = t.slog.length; await pg.click('#pal-add'); const add = await line(/^§PALETTE-ADD /, m, 60000);
  const key = await pg.evaluate(() => { const e = window.DesignerPalette.cached('IfcBeamType').find(x => /15 x 28/.test(x.name)); return e ? e.key : null; }); if (!key) { t.assert('P2 the Garage lists its 15 x 28 beam', false, (add || '').slice(0, 300)); return; }
  await pg.evaluate(k => document.querySelector('.pal-row[data-key="' + k + '"]').scrollIntoView(), key); await sleep(200); m = t.slog.length; await pg.click('.pal-row[data-key="' + key + '"]'); await line(/type=(pal:)?\S+ \(from the palette\)/, m);
  // two real columns 4 to 12 m apart, and the storey nearest the top of the first
  const q = await pg.evaluate(() => { const S = window.Bonsai.itemdrag._buildInsertMaps().classByFid, C = window.Bonsai.group().children.filter(o => o.isMesh && S[o.userData.featureId] === 'IfcColumn').map(o => { const b = new window.THREE.Box3().setFromObject(o); return { f: o.userData.featureId, x: (b.min.x + b.max.x) / 2, y: (b.min.y + b.max.y) / 2, w: b.max.x - b.min.x, top: b.max.z }; });
    let best = null; for (const a of C) for (const b of C) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (a.f < b.f && d > 4 && d < 12 && a.w < 1 && b.w < 1 && (!best || d < best.d)) best = { a, b, d }; } if (!best) return { n: C.length };
    const L = window.DesignerWall._levelChoices().model.slice().sort((x, y) => Math.abs(x.z - best.a.top) - Math.abs(y.z - best.a.top))[0]; return Object.assign(best, { n: C.length, lv: L && { v: 'm:' + L.guid, z: L.z, name: L.name } }); });
  if (!q.a || !q.lv) { t.assert('P2 the Garage has two columns to span', false, JSON.stringify(q)); return; }
  await pg.select('#dim-level', q.lv.v); await sleep(200); await pg.evaluate((x, y, z) => window.__c.plan(x, y, z, 18), (q.a.x + q.b.x) / 2, (q.a.y + q.b.y) / 2, q.lv.z); await sleep(300);
  const n = await pg.evaluate(() => window.__c.n()); m = t.slog.length; await click(q.a.x + 0.2, q.a.y + 0.15, q.lv.z); const r = await at(q.b.x - 0.2, q.b.y + 0.15, q.lv.z), c = r.rows.find(x => x.t === 'GEOM_BEAM'), snaps = t.slog.slice(m).filter(l => /^§WALL-SNAP kind=/.test(l)).map(l => l.slice(11, 40));
  const near = (p, o) => p && Math.hypot(p[0] - o.x, p[1] - o.y) < 1e-3, b = c ? await pg.evaluate(f => window.__c.box(f), c.id) : null;
  t.assert('P2 a Palette section, a storey, a click beside each of two columns: one beam, centre to centre, top at the storey', c && near(c.p.line[0], q.a) && near(c.p.line[1], q.b) && c.p.level != null && c.p.typeRef != null && b && ok(b[5], q.lv.z) && ok(b[5] - b[4], 0.7112, 1e-3), r.l.slice(0, 230) + ' columns ' + JSON.stringify([q.a, q.b].map(o => [+o.x.toFixed(3), +o.y.toFixed(3)])) + ' storey ' + q.lv.name + ' z=' + q.lv.z.toFixed(3) + ' snaps=' + snaps + ' line=' + JSON.stringify(c && c.p.line) + ' box=' + JSON.stringify(b && b.map(v => +v.toFixed(3))));
  await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await sleep(1500); const n4 = await pg.evaluate(() => window.Bonsai.oplog.cursor);
  t.assert('P3 one Ctrl+Z takes it all back', c && n4 === n && await pg.evaluate(f => !window.__c.box(f), c.id), 'cursor=' + n4 + ' before=' + n);
}, { protocolTimeout: 600000 });
