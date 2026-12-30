#!/usr/bin/env node
// PROVES: modeller/designer_wall.js the Stair tool by clicks
// PROVES: modeller/stair_geom.js a stair between two storeys of an opened building
/**
 * # ⚠ DO NOT REMOVE — W-STAIR-PAGE (prompts/SPEC_STAIRS.md; the maths: witness_stair.js). Read the log after every run.
 * ISSUE: a stair tool proven through its functions may still be unreachable, or miss the clicks, the storeys of an opened building or the outline under the hand, in the real page.
 * Headless page, real button, fields and clicks, on the Duplex as opened. P1 the Stair button turns the tool on · P2 a storey chosen, a type typed, the first click, the hand moved: the
 * outline under the hand has the size the stair will have · P3 the second click: one stair from that storey to the next one above, its steps counted from the typed limit · P4 Ctrl+Z takes it back ·
 * P5 (SPEC_STAIRS.md §3a) drawn again after that undo with nothing chosen anew, a stair clicked under the building's own upper floor: that floor is open over the flight and nowhere else · P6 one Ctrl+Z closes it.
 */
'use strict';
const { runE2E } = require('./e2e_harness');
runE2E('W-STAIR-PAGE', async (t) => {
  const pg = t.pg, sleep = t.sleep, ok = (a, b, r) => Math.abs(a - b) <= (r || 1e-3) * Math.max(1, Math.abs(b));
  const line = async (re, m, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 30000)) { const l = t.slog.slice(m).find(x => re.test(x)); if (l) return l; await sleep(100); } return null; };
  await t.open('Duplex'); await pg.waitForFunction(() => !!window.__dwGeoBuf && window.Bonsai.group().children.length > 100, { timeout: 120000, polling: 300 }); await sleep(3000);
  await pg.evaluate(() => { window.__c = {
    plan(x, y, z, h) { const c = window.A.camera, k = window.A.controls; c.up.set(0, 1, 0); c.position.set(x, y, z + h); k.target.set(x, y, z); k.update(); c.updateMatrixWorld(true); if (window.A.requestRender) window.A.requestRender(); },
    px(x, y, z) { const v = new window.THREE.Vector3(x, y, z).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
    n() { return window.Bonsai.oplog.length; }, rows(n) { return window.Bonsai.oplog._geomOps().slice(n).map(o => ({ id: o.id, t: o.op_type, p: o.parameters })); },
    box(f) { const m = window.Bonsai.meshFor(f); if (!m) return null; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return [b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z]; },
    ghost() { const g = window.DesignerWall._grp, L = g ? g.children.filter(o => o.isLine && o.geometry.attributes.position.count === 5) : []; if (!L.length) return null; const p = L[0].geometry.attributes.position, b = [Infinity, -Infinity, Infinity, -Infinity];
      for (let i = 0; i < p.count; i++) { b[0] = Math.min(b[0], p.getX(i)); b[1] = Math.max(b[1], p.getX(i)); b[2] = Math.min(b[2], p.getY(i)); b[3] = Math.max(b[3], p.getY(i)); } return b; } }; });
  const type = async (sel, v) => { await pg.click(sel, { clickCount: 3 }); await pg.keyboard.press('Backspace'); if (v) await pg.keyboard.type(v); await pg.evaluate(() => document.activeElement.blur()); };
  const press = async (x, y, z) => { const p = await pg.evaluate((a, b, c) => window.__c.px(a, b, c), x, y, z); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.down(); await sleep(40); await pg.mouse.up(); await sleep(150); };
  let m = t.slog.length;
  if (!await pg.$('#b-stair')) { t.assert('P1 the Stair button', false, 'there is none (main)'); return; }
  await t.clickSel('#b-stair'); const on = await line(/^§STAIR tool on/, m); await sleep(500);
  t.assert('P1 the Stair button turns the tool on', !!on, on || '(no §STAIR tool on line)');
  // two storeys of the building itself, one above the other
  const q = await pg.evaluate(() => { const L = window.DesignerWall._levelChoices().model.slice().sort((a, b) => a.z - b.z); for (let i = 0; i + 1 < L.length; i++) { const d = L[i + 1].z - L[i].z; if (d > 2.4 && d < 4.5) return { v: 'm:' + L[i].guid, z: L[i].z, name: L[i].name, top: L[i + 1].name, rise: d, n: L.length }; } return { n: L.length }; });
  if (!q.v) { t.assert('P2 the Duplex has two storeys to join', false, JSON.stringify(q)); return; }
  const N = Math.max(2, Math.ceil(q.rise / 0.2 - 1e-9)), riser = q.rise / N, run = (N - 1) * 0.25, X = 40, Y = 40;
  await pg.select('#dim-level', q.v); await sleep(200); await type('#dim-col-sec', '0.2x0.25x0.914'); await pg.evaluate((x, y, z) => window.__c.plan(x, y, z, 16), X + 2, Y, q.z); await sleep(300);
  const n0 = await pg.evaluate(() => window.__c.n()); await press(X, Y, q.z);
  { const p = await pg.evaluate((a, b, c) => window.__c.px(a, b, c), X + 1.5, Y, q.z); await pg.mouse.move(p[0], p[1]); await sleep(60); await pg.mouse.move(p[0] + 1, p[1]); await sleep(300); }
  const g = await pg.evaluate(() => window.__c.ghost());
  t.assert('P2 the outline under the hand is the size the stair will have', g && ok(g[1] - g[0], run) && ok(g[3] - g[2], 0.914) && ok(g[0], X, 2e-3) && Math.abs((g[2] + g[3]) / 2 - Y) < 0.05, 'outline=' + JSON.stringify(g && g.map(v => +v.toFixed(3))) + ' want run=' + run.toFixed(3) + ' width=0.914 from x=' + X + ' (storey ' + q.name + ' to ' + q.top + ', rise ' + q.rise.toFixed(4) + ', ' + N + ' risers)');
  m = t.slog.length; await press(X + 1.5, Y, q.z); const l = await line(/^§STAIR commit |^§STAIR-REFUSE /, m, 120000); if (l && / commit /.test(l)) await t.foldSettled(m, 60000);
  const rows = await pg.evaluate(k => window.__c.rows(k), n0), s = rows.find(r => r.t === 'GEOM_STAIR'), b = s ? await pg.evaluate(f => window.__c.box(f), s.id) : null;
  t.assert('P3 the second click: one stair from that storey to the next above, counted from the typed limit', s && rows.filter(r => r.t === 'GEOM_STAIR').length === 1 && rows.filter(r => r.t === 'GEOM_TYPE').length === 1 && s.p.typeRef != null && s.p.level != null && s.p.top && s.p.top.level != null && ok(s.p.height, q.rise) &&
    b && ok(b[1] - b[0], run) && ok(b[3] - b[2], 0.914) && ok(b[4], q.z, 2e-3) && ok(b[5], q.z + (N - 1) * riser, 2e-3), (l || '(no line)').slice(0, 260) + ' rows=' + rows.map(r => r.t) + ' box=' + JSON.stringify(b && b.map(v => +v.toFixed(3))) + ' want z=' + q.z.toFixed(3) + '..' + (q.z + (N - 1) * riser).toFixed(3));
  await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await sleep(1500); const n4 = await pg.evaluate(() => window.Bonsai.oplog.cursor);
  t.assert('P4 one Ctrl+Z takes it all back', s && n4 === n0 && await pg.evaluate(f => !window.__c.box(f), s.id), 'cursor=' + n4 + ' before=' + n0);
  // P5 P6 under the Duplex's own upper floor (its largest one whose top is at the storey above)
  const up = await pg.evaluate(z => { const C = window.Bonsai.itemdrag._buildInsertMaps().classByFid; return Object.keys(C).filter(f => /^IfcSlab/.test(C[f])).map(f => ({ f: +f, b: window.__c.box(+f) })).filter(q => q.b && Math.abs(q.b[5] - z) < 0.05).sort((p, q) => (q.b[1] - q.b[0]) * (q.b[3] - q.b[2]) - (p.b[1] - p.b[0]) * (p.b[3] - p.b[2]))[0] || null; }, q.z + q.rise);
  if (!up) { t.assert('P5 the Duplex has a floor at the storey above', false, 'none'); return; }
  const fx = (up.b[0] + up.b[1]) / 2, fy = (up.b[2] + up.b[3]) / 2 - run / 2; await pg.evaluate((x, y, z) => window.__c.plan(x, y, z, 16), fx, fy + 2, q.z); await sleep(300);
  await pg.evaluate(() => { window.__c.probe = (f, P, run) => { const m = window.Bonsai.meshFor(f); if (!m) return null; const p = m.geometry.attributes.position, ix = m.geometry.index, N = ix ? ix.count : p.count, d = P.dir, h = 0.457, at = k => { const i = ix ? ix.getX(k) : k; return [p.getX(i), p.getY(i)]; };
    const hits = q => { let c = 0; for (let k = 0; k < N; k += 3) { const a = at(k), b = at(k + 1), e = at(k + 2), s = (i, j) => (q[0] - j[0]) * (i[1] - j[1]) - (i[0] - j[0]) * (q[1] - j[1]), x = s(a, b), y = s(b, e), z = s(e, a); if ((x > 1e-12 && y > 1e-12 && z > 1e-12) || (x < -1e-12 && y < -1e-12 && z < -1e-12)) c++; } return c; };
    const w = (s, u) => hits([P.at[0] + d[0] * s - d[1] * u, P.at[1] + d[1] * s + d[0] * u]); return { i: [w(0.01, 0.1), w(run - 0.01, -0.13), w(run * 0.51, h - 0.01), w(run * 0.47, 0.01 - h), w(run * 0.31, 0.07)], o: [w(-0.01, 0.1), w(run + 0.01, -0.13), w(run * 0.51, h + 0.01), w(run * 0.47, -0.01 - h)] }; }; });
  const n5 = await pg.evaluate(() => window.__c.n()); await press(fx, fy, q.z); m = t.slog.length; await press(fx, fy + 1.5, q.z); const l5 = await line(/^§STAIR-HOLE stair=|^§STAIR-REFUSE /, m, 120000); if (l5 && /^§STAIR-HOLE/.test(l5)) await t.foldSettled(m, 60000);
  const r5 = await pg.evaluate(k => window.__c.rows(k), n5), s5 = r5.find(r => r.t === 'GEOM_STAIR'), c5 = r5.filter(r => r.t === 'GEOM_CUT'), pr = s5 ? await pg.evaluate((f, P, r) => window.__c.probe(f, P, r), up.f, s5.p, run) : null;
  t.assert('P5 clicked under the upper floor: that floor is open over the flight, solid 1 cm beside it', s5 && c5.some(c => c.p.parent === up.f && c.p.stair === s5.id) && pr && pr.i.every(c => c === 0) && pr.o.every(c => c > 0), (l5 || '(no line)').slice(0, 220) + ' floor=#' + up.f + ' inside=' + (pr && pr.i) + ' outside=' + (pr && pr.o));
  await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await sleep(1500); const n6 = await pg.evaluate(() => window.Bonsai.oplog.cursor), p6 = s5 ? await pg.evaluate((f, P, r) => window.__c.probe(f, P, r), up.f, s5.p, run) : null;
  t.assert('P6 one Ctrl+Z takes the stair and closes the floor', s5 && n6 === n5 && p6 && p6.i.every(c => c > 0) && await pg.evaluate(f => !window.__c.box(f), s5.id), 'cursor=' + n6 + ' before=' + n5 + ' inside=' + (p6 && p6.i));
}, { protocolTimeout: 600000 });
