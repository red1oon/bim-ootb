#!/usr/bin/env node
// PROVES: modeller/bonsai_gridmove.js a drag step on a big building
/**
 * # ⚠ DO NOT REMOVE — W-GRID-STEP-COST (prompts/SPEC_MOVE_GRID.md §7). Read the log after every run.
 * ISSUE: a drag step of a grid line on Hospital (14,400 held elements) took 0.5 to 0.7 s: too slow to look smooth.
 * Headless page, software drawing, real Open of Hospital, a real drag of one inner line. Prints the step's own time (§GRID-LIVE), a fingerprint of the
 * plan at a fixed distance (the answer must not change with the speed), and the functions that hold the time (CPU profile).
 */
'use strict';
const T0 = Date.now(), at = w => console.log('§GRID-STEP at ' + ((Date.now() - T0) / 1000).toFixed(1) + ' s: ' + w);
const { runE2E } = require('./e2e_harness');
// a CPU profile → the functions that hold the time, by themselves and with what they call, in ms (over n)
function where(P, n) {
  const node = {}, up = {}, self = {}, tot = {}; P.nodes.forEach(x => { node[x.id] = x; (x.children || []).forEach(c => { up[c] = x.id; }); });
  P.samples.forEach((id, i) => { const seen = {}; let first = true; for (let k = id; k; k = up[k]) { const f = node[k].callFrame, key = f.functionName + ' ' + f.url.split('/').pop().split('?')[0] + ':' + (f.lineNumber + 1); if (first) self[key] = (self[key] || 0) + P.timeDeltas[i]; if (!seen[key]) { tot[key] = (tot[key] || 0) + P.timeDeltas[i]; seen[key] = 1; } first = false; } });
  return [self, tot].map(o => Object.entries(o).sort((x, y) => y[1] - x[1]).filter(e => !/^\((root|program|idle)/.test(e[0])).slice(0, 22).map(e => (e[1] / 1000 / n).toFixed(1) + ' ' + e[0]).join(' | '));
}
runE2E('W-GRID-STEP-COST', async (t) => {
  const pg = t.pg, sleep = t.sleep; await t.open('Hospital'); at('opened'); await sleep(4000); await t.clickSel('#b-gridmove'); await sleep(500);
  // an inner line that carries much, and a place on it where the pointer reaches it
  const L = await pg.evaluate(() => { const G = window.Bonsai.grid, GM = window.Bonsai.gridmove, best = [];
    GM.beginDragSession('x', 0); const inner = G.xs.map((x, i) => i).slice(1, -1), step = Math.max(1, Math.floor(inner.length / 3));   // a few lines across the building, one session
    inner.filter((v, k) => k % step === 0).forEach(i => best.push({ i, x: G.xs[i], n: GM.previewCommands('gx' + i, 0.5).commands.length })); GM.endDragSession();
    best.sort((a, b) => b.n - a.n); const b = best[0], r = G.span('x', b.i), c = window.A.camera, k = window.A.controls, y = (r[0] + r[1]) / 2, z = G.z || 0;
    c.position.set(b.x, y - 1, z + 60); k.target.set(b.x, y, z); k.update(); c.updateMatrixWorld(true);
    return { id: 'gx' + b.i, x: b.x, y, z, n: b.n, source: G.source, lines: G.xs.length + G.ys.length }; });
  at('line chosen'); console.log('§GRID-STEP line=' + JSON.stringify(L));
  // the pointer meets the plane z = 0 (GROUND), so that is where the line is taken
  const px = (x) => pg.evaluate((x, y) => { const v = new window.THREE.Vector3(x, y, 0).project(window.A.camera), r = window.A.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, x, L.y);
  await sleep(1500); const a = await px(L.x), b = await px(L.x + 0.6);
  const cdp = await pg.createCDPSession(); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await pg.mouse.move(a[0], a[1]); await sleep(300); await pg.mouse.down(); await sleep(800);
  at('line held'); await cdp.send('Profiler.start'); const N = 8; for (let i = 1; i <= N; i++) { await pg.mouse.move(a[0] + (b[0] - a[0]) * i / N, a[1] + (b[1] - a[1]) * i / N); await sleep(30); }
  await sleep(200); const { profile: P } = await cdp.send('Profiler.stop');
  at('dragged'); const fp = await pg.evaluate(id => { const p = window.Bonsai.gridmove.previewCommands(id, 0.5), s = JSON.stringify([p.commands, p.riders, p.excluded, p.held, p.refusals, p.cutRiders, p.dimLabel]); let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return { h: h.toString(16), n: p.commands.length, riders: p.riders.length, held: p.held.length }; }, L.id);
  let m = t.slog.length; await pg.keyboard.press('Escape'); await pg.mouse.up(); await sleep(500);
  const live = t.slog.slice(m).find(l => /§GRID-LIVE frames=/.test(l)) || '', med = +((/median_ms=([\d.]+)/.exec(live) || [])[1]);
  const [self, tot] = where(P, N);
  console.log('§GRID-STEP fingerprint=' + JSON.stringify(fp)); console.log('§GRID-STEP ' + live); console.log('§GRID-STEP self ms/step: ' + self); console.log('§GRID-STEP total ms/step: ' + tot);
  t.assert('T1 the drag was real: steps measured, elements carried', med > 0 && fp.n > 20, live);
  t.assert('T2 a step answers within 50 ms (median, software drawing, the whole of Hospital held)', med <= 50, 'median_ms=' + med);
  // the release: the line is pulled again and let go
  await t.clickSel('#b-gridmove'); await sleep(300); await pg.mouse.move(a[0], a[1]); await sleep(200); await pg.mouse.down(); await sleep(500); await pg.mouse.move(b[0], b[1], { steps: 2 }); await sleep(400);
  await pg.evaluate(() => { const w = window, L = w.__longTasks = []; new PerformanceObserver(l => l.getEntries().forEach(e => L.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] }); w.addEventListener('pointerup', () => { w.__upAt = performance.now(); }, { capture: true, once: true }); });
  m = t.slog.length; await cdp.send('Profiler.start'); await pg.mouse.up(); for (let i = 0; i < 100 && !t.slog.slice(m).some(l => /§EDIT_REPORT_COST/.test(l)); i++) await sleep(100); await sleep(700);
  const R = where((await cdp.send('Profiler.stop')).profile, 1), lt = await pg.evaluate(() => ({ up: Math.round(window.__upAt), long: window.__longTasks.map(e => [e[0] - Math.round(window.__upAt), e[1]]) }));
  at('released'); t.slog.slice(m).filter(l => /\bms=|§\S*MS\b|_ms=|verify=/.test(l)).slice(0, 30).forEach(l => console.log('§GRID-RELEASE log ' + l.slice(0, 330)));
  const busy = lt.long.filter(e => e[0] > -20).reduce((x, e) => x + e[1], 0), last = lt.long.reduce((x, e) => Math.max(x, e[0] + e[1]), 0);
  console.log('§GRID-RELEASE blocks (start after release, ms): ' + JSON.stringify(lt.long) + ' busy_ms=' + busy + ' last_ends_ms=' + last); console.log('§GRID-RELEASE self ms: ' + R[0]); console.log('§GRID-RELEASE total ms: ' + R[1]);
  t.assert('T3 the release was real: the edit is in the log and reported', t.slog.slice(m).some(l => /§GRIDMOVE commit grid=/.test(l)) && busy > 0, 'busy_ms=' + busy);
}, { protocolTimeout: 600000 });
