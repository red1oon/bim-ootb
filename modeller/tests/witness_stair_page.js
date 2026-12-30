#!/usr/bin/env node
// PROVES: modeller/designer_wall.js the Stair tool by clicks
// PROVES: modeller/stair_geom.js a stair between two storeys of an opened building
// PROVES: modeller/stair_geom.js the ceiling under the floor above is opened too
// PROVES: modeller/edit_report_panel.js a placed stair's flags and openings in the panel
// PROVES: modeller/edit_shapes.js an element's name as the opened file gives it
/**
 * # ⚠ DO NOT REMOVE — W-STAIR-PAGE (prompts/SPEC_STAIRS.md; the maths: witness_stair.js). Read the log after every run.
 * ISSUE: a stair tool proven through its functions may still be unreachable, or miss the clicks, the storeys of an opened building or the outline under the hand, in the real page.
 * Headless page, real button, fields and clicks, on the Duplex as opened. P1 the Stair button turns the tool on · P2 a storey chosen, a type typed, the first click, the hand moved: the
 * outline under the hand has the size the stair will have · P3 the second click: one stair from that storey to the next one above, its steps counted from the typed limit · P4 Ctrl+Z takes it back ·
 * P7 to P10 (SPEC_STAIRS.md §3b) the "What this edit did" panel: the floors opened and a wall passed through, by the file's own names; Ctrl+Z hides it ·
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
  // P5b (SPEC_STAIRS.md §3c) looked at from straight above: no floor and no ceiling stands between the eye and the treads. 45 points on the treads (3 across each of the 15); for each, the
  // first thing a straight-down ray meets. A wall the stair passes through may be met (it is flagged); a slab or a covering may not. On main: IfcCovering #196, the ceiling of the storey, at 20 of 45.
  const top5 = s5 ? await pg.evaluate((P, rise, N, sid) => { const T = window.THREE, C = window.Bonsai.itemdrag._buildInsertMaps().classByFid, G = window.Bonsai.group().children.filter(o => o.isMesh && o.visible && !o.userData.anchor), rc = new T.Raycaster(), out = { stair: 0, flat: {}, wall: 0, other: 0, n: 0 };
    for (let i = 0; i < N - 1; i++) for (const u of [-0.3, 0, 0.3]) { const x = P.at[0] + P.dir[0] * (i + 0.5) * 0.25 - P.dir[1] * u, y = P.at[1] + P.dir[1] * (i + 0.5) * 0.25 + P.dir[0] * u, zt = P.base.z + rise; out.n++;
      rc.set(new T.Vector3(x, y, zt + 0.06), new T.Vector3(0, 0, -1)); rc.far = rise + 0.2; const h = rc.intersectObjects(G, false)[0], f = h ? h.object.userData.featureId : null, c = String(C[f] || '');
      if (f === sid) out.stair++; else if (/^Ifc(Slab|Covering)/.test(c)) out.flat[c + '#' + f] = (out.flat[c + '#' + f] || 0) + 1; else if (/^IfcWall/.test(c)) out.wall++; else out.other++; } return out; }, s5.p, q.rise, N, s5.id) : null;
  t.assert('P5b from straight above no floor or ceiling is met before the treads (the ceiling under the floor is opened too)', top5 && top5.n === 45 && Object.keys(top5.flat).length === 0 && top5.stair > 0 && top5.stair + top5.wall + top5.other === 45, 'first met, of ' + (top5 && top5.n) + ' rays: stair=' + (top5 && top5.stair) + ' walls=' + (top5 && top5.wall) + ' other=' + (top5 && top5.other) + ' floors or ceilings=' + JSON.stringify(top5 && top5.flat) + ' cut=' + JSON.stringify(c5.map(c => [c.p.parent, c.p.host_kind || 'floor'])));
  // P7 (SPEC_STAIRS.md §3b) the panel: what was done, each floor by the file's own name (read here from the building's data, not from the page's reader)
  await pg.evaluate(() => { window.__c.names = (fs) => { const g = window.__arcGuidByFid || {}, db = new window.SQL.Database(new Uint8Array(window.__dwBuf)); try { return fs.map(f => { const r = g[f] ? db.exec("SELECT element_name FROM elements_meta WHERE guid='" + String(g[f]).replace(/'/g, "''") + "'") : []; return r.length && r[0].values.length ? r[0].values[0][0] : null; }); } finally { db.close(); } };
    window.__c.panel = () => { const e = document.getElementById('edit-report'); if (!e || e.style.display === 'none') return null; const rows = k => [...e.querySelectorAll('[data-row="' + k + '"]')].map(d => d.textContent); return { what: (e.querySelector('.er-what') || {}).textContent, done: rows('opening'), wall: rows('through-wall'), nc: (e.querySelector('.er-nc') || {}).textContent, li: e.querySelectorAll('ul li').length }; }; });
  const l7 = await line(/^§PLACED_REPORT \{/, m, 30000); await sleep(200); const pn = await pg.evaluate(() => window.__c.panel()), nm5 = await pg.evaluate(fs => window.__c.names(fs), c5.map(c => c.p.parent)), want5 = c5.map((c, i) => 'Opening cut in ' + (c.p.host_kind || 'floor') + ' ' + (nm5[i] ? '"' + nm5[i] + '" ' : '') + '#' + c.p.parent);
  t.assert('P7 the panel says what was done: each floor opened, by the name the file gives it', !!l7 && pn && s5 && c5.length > 0 && nm5.some(Boolean) && want5.every(x => pn.done.includes(x)) && pn.done.length === c5.length && new RegExp('^Stair #' + s5.id + ' placed: ' + N + ' risers').test(pn.what) && /^NOT checked: \d+ items/.test(pn.nc) && pn.li >= 1, 'panel=' + JSON.stringify(pn) + ' want=' + JSON.stringify(want5) + ' line=' + (l7 || '(no §PLACED_REPORT line)').slice(0, 160));
  await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await sleep(1500); const n6 = await pg.evaluate(() => window.Bonsai.oplog.cursor), p6 = s5 ? await pg.evaluate((f, P, r) => window.__c.probe(f, P, r), up.f, s5.p, run) : null;
  t.assert('P6 one Ctrl+Z takes the stair and closes the floor', s5 && n6 === n5 && p6 && p6.i.every(c => c > 0) && await pg.evaluate(f => !window.__c.box(f), s5.id), 'cursor=' + n6 + ' before=' + n5 + ' inside=' + (p6 && p6.i));
  // P8 the report belongs to one state of the model: that Ctrl+Z hid it
  const p8 = await pg.evaluate(() => window.__c.panel());
  t.assert('P8 the Ctrl+Z that took the stair hid its report', !!pn && p8 === null, 'shown before=' + !!pn + ' after=' + JSON.stringify(p8));
  // P9 a stair clicked across one of the building's own walls: placed, and the panel names that wall as the file does
  const wl = await pg.evaluate(z => { const C = window.Bonsai.itemdrag._buildInsertMaps().classByFid; return Object.keys(C).filter(f => /^IfcWall/.test(C[f])).map(f => ({ f: +f, b: window.__c.box(+f) })).filter(q => q.b && q.b[4] < z + 0.3 && q.b[5] > z + 1.5 && Math.max(q.b[1] - q.b[0], q.b[3] - q.b[2]) > 2.5 && Math.min(q.b[1] - q.b[0], q.b[3] - q.b[2]) < 0.5)
    .sort((p, q) => Math.max(q.b[1] - q.b[0], q.b[3] - q.b[2]) - Math.max(p.b[1] - p.b[0], p.b[3] - p.b[2]))[0] || null; }, q.z);
  if (!wl) { t.assert('P9 the Duplex has a straight wall on that storey', false, 'none'); return; }
  const alongX = (wl.b[1] - wl.b[0]) > (wl.b[3] - wl.b[2]), wc = [(wl.b[0] + wl.b[1]) / 2, (wl.b[2] + wl.b[3]) / 2], a9 = alongX ? [wc[0], wc[1] - 1] : [wc[0] - 1, wc[1]], b9 = alongX ? [wc[0], wc[1] + 0.5] : [wc[0] + 0.5, wc[1]];
  await pg.evaluate((x, y, z) => window.__c.plan(x, y, z, 16), wc[0], wc[1], q.z); await sleep(300);
  const n9 = await pg.evaluate(() => window.__c.n()); await press(a9[0], a9[1], q.z); m = t.slog.length; await press(b9[0], b9[1], q.z);
  const f9 = await line(/^§STAIR-FIT fid=|^§STAIR-REFUSE /, m, 120000), l9 = f9 && /^§STAIR-FIT/.test(f9) ? await line(/^§PLACED_REPORT \{/, m, 30000) : null; if (l9) await t.foldSettled(m, 60000); await sleep(200);
  const rep9 = l9 ? JSON.parse(l9.slice('§PLACED_REPORT '.length)) : null, p9 = await pg.evaluate(() => window.__c.panel()), nm9 = (await pg.evaluate(fs => window.__c.names(fs), [wl.f]))[0], thr9 = rep9 && rep9.flags.find(x => x.id === 'through-wall');
  t.assert('P9 a stair across the building\'s own wall is placed, and the panel names the wall as the file does', !!nm9 && thr9 && thr9.fids.includes(wl.f) && p9 && p9.wall.length === 1 && p9.wall[0].includes('"' + nm9 + '" #' + wl.f) && /^It passes through wall/.test(p9.wall[0]) && (await pg.evaluate(k => window.__c.rows(k), n9)).some(r => r.t === 'GEOM_STAIR'),
    'wall=#' + wl.f + ' its name in the file=' + JSON.stringify(nm9) + ' panel row=' + JSON.stringify(p9 && p9.wall) + ' fit=' + (f9 || '(no line)').slice(0, 200));
  m = t.slog.length; await pg.keyboard.down('Control'); await pg.keyboard.press('z'); await pg.keyboard.up('Control'); await sleep(1500); const st = await line(/^§EDIT_REPORT stale/, m, 5000), p10 = await pg.evaluate(() => window.__c.panel()), n10 = await pg.evaluate(() => window.Bonsai.oplog.cursor);
  t.assert('P10 one Ctrl+Z takes that stair and its report', !!p9 && p10 === null && !!st && n10 === n9, 'cursor=' + n10 + ' before=' + n9 + ' panel=' + JSON.stringify(p10) + ' ' + (st || '(no stale line)'));
}, { protocolTimeout: 600000 });
