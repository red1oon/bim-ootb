#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-MODEL-EDGES. SPEC: bim-ootb prompts/RVT_LANE_LOG.md §RVT-EDGE-LINES. Read the § log after EVERY run.
// ISSUE IT EXPOSES: Revit shows a model's edges as black lines, our canvas shows none, so two pictures of one shape differ on every edge. Does the pass draw the edges, and only them?
//   ED1 a box: each of its nine visible edges found along its length (pixels read back), no black pixel well inside a face; both kinds of camera
//   ED2 a plane seen at a slant, alone: its rim only   ED3 off: the canvas is the same to the byte as before it was ever on   RED: the threshold at 0 blackens the faces
// The numbers are read from the canvas; no eye is asked. usage: node viewer/tests/witness_model_edges.js
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(__dirname, '..', '..'), NM = process.env.NODE_MODULES || path.join(process.env.HOME, 'bim-compiler/node_modules');
const puppeteer = require(path.join(NM, 'puppeteer')), fails = [], claim = (n, ok) => { if (!ok) fails.push(n); return ok ? 'PASS' : 'FAIL'; };
const PAGE = `<!doctype html><script type="importmap">{"imports":{"three":"/viewer/lib/three.module.min.js"}}</script><script src="/common/model_edges.js"></script><script type="module">
import * as T from 'three'; const W = 400, H = 300;
const r = new T.WebGLRenderer({ preserveDrawingBuffer: true, antialias: false }); r.setSize(W, H, false); document.body.appendChild(r.domElement);
const read = () => { const g = r.getContext(), a = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, a); return a; };
const cams = { parallel: new T.OrthographicCamera(-4, 4, 3, -3, .1, 100), perspective: new T.PerspectiveCamera(40, W / H, .1, 2000) };
for (const c of Object.values(cams)) { c.position.set(6, 5, 8); c.lookAt(0, 0, 0); c.updateMatrixWorld(); }
const scene = kind => { const s = new T.Scene(); s.background = new T.Color(0xffffff); const m = new T.Mesh(kind === 'box' ? new T.BoxGeometry(2, 2, 2) : new T.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x88aacc, side: 2 })); s.add(m);
  s.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-.5, 1.2, .5), new T.Vector3(.5, 1.2, .5)]), new T.LineBasicMaterial({ color: 0xff0000 }))); return s; };
const black = (a, x, y) => { const i = 4 * (y * W + x); return a[i] < 20 && a[i + 1] < 20 && a[i + 2] < 20; };
window.run = (kind, view, bend) => {
  const s = scene(kind), c = cams[view]; r.render(s, c); const before = read(), e = ModelEdges.make(T, r); if (bend != null) e.uniforms.bend.value = bend; e.render(s, c); const on = read(); e.dispose(); r.render(s, c); const off = read();
  const at = (x, y, z) => { const p = new T.Vector3(x, y, z).project(c); return [(p.x + 1) / 2 * W, (p.y + 1) / 2 * H]; };
  const seg = kind === 'box' ? [[[-1,1,1],[1,1,1]],[[1,1,1],[1,1,-1]],[[1,1,-1],[-1,1,-1]],[[-1,1,-1],[-1,1,1]],[[1,1,1],[1,-1,1]],[[-1,1,1],[-1,-1,1]],[[1,1,-1],[1,-1,-1]],[[-1,-1,1],[1,-1,1]],[[1,-1,1],[1,-1,-1]]] : [[[-2,0,2],[2,0,2]],[[2,0,2],[2,0,-2]],[[2,0,-2],[-2,0,-2]],[[-2,0,-2],[-2,0,2]]];
  const L = seg.map(([a, b]) => [at(...a), at(...b)]), found = L.map(([a, b]) => { let n = 0; for (let i = 1; i < 40; i++) { const x = a[0] + (b[0] - a[0]) * i / 40, y = a[1] + (b[1] - a[1]) * i / 40; let hit = false; for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) hit = hit || black(on, Math.floor(x) + dx, Math.floor(y) + dy); n += hit; } return Math.round(100 * n / 39); });
  const away = (x, y) => Math.min(...L.map(([a, b]) => { const d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2))); return Math.hypot(x - a[0] - t * d[0], y - a[1] - t * d[1]); }));
  let inside = 0, total = 0, face = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const b = black(on, x, y), i = 4 * (y * W + x), body = before[i] < 250; total += b; if (away(x + .5, y + .5) > 3) { inside += b; face += body; } }
  return { found, inside, total, face, same: before.every((v, i) => v === off[i]) };
}; window.ready = 1;</script>`;
(async () => {
  const srv = http.createServer((q, s) => { const u = q.url.split('?')[0]; if (u === '/') { s.setHeader('content-type', 'text/html'); return s.end(PAGE); } const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', 'text/javascript'); s.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); delete process.env.DBUS_SESSION_BUS_ADDRESS;
  const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/§MODEL_EDGES|rror/.test(m.text())) console.log('  page: ' + m.text().slice(0, 200)); });
    await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction('window.ready', { timeout: 20000 }).catch(() => { throw new Error('page not ready: ' + errs.join(' | ')); });
    const go = (...a) => p.evaluate((...x) => window.run(...x), ...a);
    for (const view of ['parallel', 'perspective']) {
      const x = await go('box', view), q = await go('plane', view), red = await go('box', view, 0);
      console.log(`§W_MODEL_EDGES_ED1 ${view}: the nine edges found along ${x.found.join(' ')} % ; black pixels well inside a face ${x.inside} of ${x.face} → ${claim('ED1 ' + view, x.found.length === 9 && x.found.every(v => v >= 95) && x.inside === 0 && x.face > 1000)}`);
      console.log(`§W_MODEL_EDGES_ED2 ${view}: a slanted plane, its rim ${q.found.join(' ')} % ; black inside ${q.inside} of ${q.face} → ${claim('ED2 ' + view, q.found.every(v => v >= 95) && q.inside === 0 && q.face > 1000)}`);
      console.log(`§W_MODEL_EDGES_ED3 ${view}: after it is off the canvas is the same to the byte=${x.same && q.same} → ${claim('ED3 ' + view, x.same && q.same)}`);
      console.log(`§W_MODEL_EDGES_RED ${view}: threshold 0: black inside a face ${red.inside} of ${red.face} → ${red.inside > 100 ? 'RED AS EXPECTED' : claim('RED ' + view, false)}`);
    }
    if (errs.length) { console.log('§W_MODEL_EDGES page errors: ' + errs.join(' | ')); fails.push('page'); }
  } finally { await b.close(); srv.close(); }
  console.log(`§W_MODEL_EDGES verdict=${fails.length ? 'FAIL ' + fails.join(',') : 'PASS'}`); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log('§W_MODEL_EDGES verdict=INCONCLUSIVE ' + e.message); process.exit(2); });
