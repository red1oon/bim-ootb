#!/usr/bin/env node
// PROVES: modeller/modeller.html the paint loop draws small elements together and the picture stays the same
/**
 * # ⚠ DO NOT REMOVE — W-DRAW-TOGETHER-PAGE (prompts/SPEC_MOVE_GRID.md §6; the maths: witness_draw_together.js). Read the log after every run.
 * ISSUE: the merged paint may look different, cost more than it saves, or leave a click without its element.
 * Headless page, software drawing, real Open of Hospital. PART=whole | xray runs one half (each opens the building itself, so the two can run side by side); without it, both.
 * The same view painted both ways in one tick and compared pixel by pixel.
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const PART = process.env.PART || 'both';
runE2E('W-DRAW-TOGETHER-PAGE' + (PART === 'both' ? '' : '-' + PART.toUpperCase()), async (t) => {
  const pg = t.pg, sleep = t.sleep; await t.open('Hospital'); const held = t.slog.find(l => /§STR-HELD building=/.test(l)) || '';
  t.assert('P1 Hospital opens with its own frame', /held=7471/.test(held), held.slice(0, 160));
  const settle = async () => { for (let i = 0; i < 300; i++) { const s = await pg.evaluate(() => { const D = window.DrawTogether.state; return D.last && D.last.waiting < 64 && D.quiet > 2; }); if (s) return true; await sleep(200); } return false; };
  const both = () => pg.evaluate(() => { const D = window.DrawTogether, A = window.A, R = A.renderer, G = window.Bonsai.group(), gl = R.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
    const one = on => { D.state.on = on; let calls = 0; const go = () => { R.info.reset(); D.paint(G, () => R.render(A.scene, A.camera)); calls = R.info.render.calls; }; go(); const ms = []; for (let i = 0; i < 5; i++) { const a = performance.now(); go(); ms.push(performance.now() - a); } const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return { calls, ms: +ms.sort((a, b) => a - b)[2].toFixed(1), px }; };
    const a = one(false), b = one(true); let n = 0, lit = 0, max = 0; for (let i = 0; i < a.px.length; i += 4) { const d = Math.max(Math.abs(a.px[i] - b.px[i]), Math.abs(a.px[i + 1] - b.px[i + 1]), Math.abs(a.px[i + 2] - b.px[i + 2])); if (d > 8) n++; if (d > max) max = d; if (a.px[i] !== a.px[0] || a.px[i + 1] !== a.px[1]) lit++; }
    return { alone: { calls: a.calls, ms: a.ms }, together: { calls: b.calls, ms: b.ms }, differ: n, lit, max, last: D.state.last }; });
  t.assert('P2 the page settles and merges by itself', await settle(), t.slog.filter(l => /§DRAW-TOGETHER merged/.test(l)).join(' ; ').slice(0, 300));
  let r; if (PART !== 'xray') {
  r = await both(); console.log('§DRAW-TOGETHER-PAGE whole ' + JSON.stringify(r)); t.assert('P3 the whole building: fewer calls, less time, the same picture (0.5 % of its pixels at most)', r.lit > 20000 && r.together.calls * 2 < r.alone.calls && r.together.ms < r.alone.ms && r.differ < r.lit * 0.005, JSON.stringify(r));
  const p = await pg.evaluate(() => { const L = window.Bonsai.oplog._geomOps().filter(x => x.parameters.ifc_class === 'IfcMember'), c = window.A.camera, k = window.A.controls, r = window.A.renderer.domElement.getBoundingClientRect(), g = window.Bonsai.group(), ms = g.children.filter(x => x.isMesh && x.visible);
    for (let i = 0; i < L.length; i += 97) { const me = window.Bonsai.meshFor(L[i].id); if (!me || !me.__tg) continue; const b = new window.THREE.Box3().setFromObject(me), q = b.getCenter(new window.THREE.Vector3()); for (const d of [[0, 0, 1.5], [0, -1.5, 0.2], [1.5, 0, 0.2], [0, 1.5, 0.2], [-1.5, 0, 0.2]]) { c.position.set(q.x + d[0], q.y + d[1], q.z + d[2]); k.target.copy(q); k.update(); c.updateMatrixWorld(true);
      const R = new window.THREE.Raycaster(); R.setFromCamera(new window.THREE.Vector2(0, 0), c); const h = R.intersectObjects(ms, false)[0]; if (h && h.object === me) return { f: L[i].id, x: r.left + r.width / 2, y: r.top + r.height / 2 }; } } return null; });
  await sleep(800); if (p) { await pg.mouse.click(p.x, p.y); await sleep(1200); }
  if (p) await pg.waitForFunction(f => { const m = window.Bonsai.meshFor(f); return m.material.emissive.getHex() && m.__tg && !m.__tg.on; }, { timeout: 15000 }, p.f).catch(() => 0);   // the paint after the click
  const sel = p && await pg.evaluate(f => { const m = window.Bonsai.meshFor(f); return { lit: m.material.emissive.getHex(), alone: !m.__tg.on, waiting: window.DrawTogether.state.last.waiting }; }, p.f);
  t.assert('P4 a click takes hold of one merged member, and it is painted by itself, lit', !!sel && sel.lit !== 0 && sel.alone, JSON.stringify([p, sel]));
  r = await both(); console.log('§DRAW-TOGETHER-PAGE close ' + JSON.stringify(r)); t.assert('P5 close by, with it selected: the same picture', r.lit > 20000 && r.differ < r.lit * 0.005, JSON.stringify(r));
  }
  if (PART === 'whole') return;
  await pg.evaluate(() => { document.getElementById('b-fit').click(); }); await pg.keyboard.press('Escape'); await sleep(500); await pg.evaluate(() => window.__xrayReveal(true)); await sleep(3000); await settle(); r = await both(); console.log('§DRAW-TOGETHER-PAGE xray ' + JSON.stringify(r));
  t.assert('P6 x-ray: merged too', r.together.calls * 2 < r.alone.calls, JSON.stringify(r));
  const mem = await pg.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null)); console.log('§DRAW-TOGETHER-PAGE heap_mb=' + mem);
}, { protocolTimeout: 600000 });
