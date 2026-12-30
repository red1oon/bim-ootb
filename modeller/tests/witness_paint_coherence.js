#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-PAINT-COHERENCE (prompts/SPEC_DESIGNER_PARITY.md §6b D2). Read the log after every run; an exit code is not evidence.
 * ISSUE: "31 % of the Duplex paints in the film's take are part-drawn — upper floors or drawn walls missing for 1–6 paints, at commits and while only
 * the cursor moves" (the film builder's flash.py on take D). One scripted session on Duplex, recorded as the page's own CDP screencast (every paint):
 * open, 3 s idle, 4 s of cursor moves (hover), the Wall tool + 4 s of cursor moves, a committed wall, Ctrl+Z, Ctrl+Y, 2 s idle.
 *   W1 COHERENT   part-drawn paints = 0: a run of 1..6 paints that each differ from the paints around the run (mean abs diff of 64x36 grey
 *                 thumbnails > 5) while those two agree (< 0.35 of it) — flash.py's rule, recomputed here. RED on main ≈ 28 % (GPU rig).
 *   W2 SCENE      every render of the scene draws the same triangles except at the commits (no 1-render dip): the scene graph is never part-built,
 *                 so a part-drawn paint is not a scene-state defect (true on main as well — it localises the cause below three.js).
 *   W3 AA KEPT    the page paints through its anti-aliased target (A.paint.ok, samples > 0) — the fix may not buy coherence by dropping anti-aliasing.
 * GL=gpu (default: NVIDIA via ANGLE gl-egl, the film rig — hold flock /tmp/claude-1000/gpu.lock) or GL=sw (SwiftShader). Fewer than 300 paints = INCONCLUSIVE.
 * usage: flock /tmp/claude-1000/s/browser.lock flock /tmp/claude-1000/gpu.lock timeout 900 node modeller/tests/witness_paint_coherence.js > log 2>&1
 */
'use strict';
require('../tools/tool_click');   // a real click on a tool opens its group first (SPEC_REVIT_LENS §4d)
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const NM = path.join(os.homedir(), 'bim-compiler', 'node_modules');
const puppeteer = require(path.join(NM, 'puppeteer')), sharp = require(path.join(NM, 'sharp'));
const ROOT = path.join(__dirname, '..', '..'), GL = process.env.GL || 'gpu', OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'wpaint-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.sql': 'text/plain' };
let pass = 0, fail = 0, inc = 0;
const check = (n, ok, d) => { if (ok === null) { inc++; console.log('INCONCLUSIVE ' + n + ' | ' + d); return; } if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + ' | ' + d); };

(async () => {
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/modeller/modeller.html'; fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const gpu = GL === 'gpu', env = Object.assign({}, process.env); if (gpu) env.__EGL_VENDOR_LIBRARY_FILENAMES = '/usr/share/glvnd/egl_vendor.d/10_nvidia.json';
  const args = ['--no-sandbox', '--ignore-gpu-blocklist', '--hide-scrollbars', '--window-size=1940,1180'].concat(gpu ? ['--use-angle=gl-egl'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']);
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 1200000, env, args });
  const pg = await br.newPage(); await pg.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  const slog = [], errs = []; pg.on('console', m => { const x = m.text(); if (/§/.test(x)) slog.push(x); }); pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  await pg.goto(base + '/modeller/modeller.html', { waitUntil: 'load', timeout: 120000 }); await pg.waitForFunction('window.__sceneReady===true && !!window.Bonsai', { timeout: 180000 });
  await pg.click('#b-open'); await sleep(300); await pg.click('#m-open-panel .mo-row[data-key="Duplex"]');
  await pg.waitForFunction(() => !!window.__dwBuf, { timeout: 120000 }).catch(() => { });
  { const t0 = Date.now(); let last = -1, same = 0; while (Date.now() - t0 < 180000) { const n = await pg.evaluate(() => window.Bonsai.group().children.filter(o => o.isMesh).length); if (n > 50 && n === last) { if (++same >= 3) break; } else same = 0; last = n; await sleep(1000); } }
  { const t1 = Date.now(); while (Date.now() - t1 < 60000 && !slog.some(l => /§SLIDE-SEED building=Duplex /.test(l))) await sleep(300); }
  await sleep(4000);
  const gl = await pg.evaluate(() => { const g = window.A.renderer.getContext(), d = g.getExtension('WEBGL_debug_renderer_info'); return { renderer: d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER), paint: window.A.paint ? { ok: !!window.A.paint.ok, samples: window.A.paint.samples || 0 } : null, aaDefault: g.getContextAttributes().antialias }; });
  console.log('§PAINT-W gl=' + GL + ' ' + JSON.stringify(gl) + ' ' + (slog.find(l => /§PAINT mode=/.test(l)) || '(no §PAINT line)'));
  // every render of the SCENE: its triangle count (the scene graph's state at the draw)
  await pg.evaluate(() => { const R = window.A.renderer, o = R.render.bind(R); window.__wpR = []; R.render = function (s, c) { const r = o(s, c); if (s === window.A.scene) window.__wpR.push({ t: Date.now() / 1000, tris: R.info.render.triangles }); return r; }; });
  // the recorder: one CDP screencast, every paint, the browser's own clock; marks on the same clock
  const frames = [], marks = []; let n = 0;
  const cdp = await pg.target().createCDPSession();
  cdp.on('Page.screencastFrame', async f => { const file = path.join(OUT, 'f' + String(n++).padStart(5, '0') + '.jpg'); fs.writeFileSync(file, Buffer.from(f.data, 'base64')); frames.push({ file, ts: f.metadata.timestamp }); try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch (e) { } });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  const mark = s => marks.push({ s, t: Date.now() / 1000 });
  const hold = async ms => { const t = Date.now(); while (Date.now() - t < ms) await sleep(50); };
  mark('idle'); await hold(3000);
  mark('hover'); for (let i = 0; i < 80; i++) { await pg.mouse.move(500 + i * 10, 350 + (i % 10) * 25); await sleep(50); }
  mark('wall-tool'); await pg.click('#b-wall'); await hold(1000); for (let i = 0; i < 80; i++) { await pg.mouse.move(600 + i * 8, 450 + (i % 7) * 20); await sleep(50); } await pg.click('#b-wall'); await hold(500);
  mark('commits');
  await pg.evaluate(async () => { const WG = await window.Bonsai.wallGeom(), c = WG.chain([[20, -20], [26, -20]], { thickness: 0.2, height: 3 }); await window.Bonsai.oplog.commitGesture(c.rows.map(P => ({ op_type: 'GEOM_WALL', params: P }))); });
  await hold(1500); await pg.mouse.move(120, 900); await hold(300); await pg.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur()); await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control'); await hold(1500);
  await pg.keyboard.down('Control'); await pg.keyboard.press('KeyY'); await pg.keyboard.up('Control'); await hold(2000);
  mark('end');
  await cdp.send('Page.stopScreencast').catch(() => { }); await sleep(500);
  const R = await pg.evaluate(() => window.__wpR);
  console.log('§PAINT-W commits ' + JSON.stringify(slog.filter(l => /^§BONSAI (undo|redo)|§MHIST|commitGesture|§OPLOG (undo|redo)/.test(l)).slice(-6).map(l => l.slice(0, 90))));
  await br.close(); srv.close();
  // W1 the flash rule over the paints
  const th = []; for (const f of frames) th.push(new Float32Array(await sharp(f.file).greyscale().resize(64, 36, { fit: 'fill' }).raw().toBuffer()));
  const d = (a, b) => { let s = 0; for (let i = 0; i < th[a].length; i++) s += Math.abs(th[a][i] - th[b][i]); return s / th[a].length; };
  const fl = new Set();
  for (let k = 1; k <= 6; k++) for (let i = 1; i < th.length - k; i++) { const p = i - 1, q = i + k; let mn = Infinity; for (let j = i; j < i + k; j++) mn = Math.min(mn, Math.min(d(j, p), d(j, q))); if (mn > 5 && d(p, q) < 0.35 * mn) for (let j = i; j < i + k; j++) fl.add(j); }
  const near = i => { const t = frames[i].ts; let m = marks[0]; marks.forEach(x => { if (x.t <= t) m = x; }); return m.s; };
  const byPhase = {}; [...fl].forEach(i => { const s = near(i); byPhase[s] = (byPhase[s] || 0) + 1; });
  const per = {}; frames.forEach((f, i) => { const s = near(i); per[s] = (per[s] || 0) + 1; });
  console.log('§PAINT-W paints=' + frames.length + ' partDrawn=' + fl.size + ' (' + (frames.length ? (100 * fl.size / frames.length).toFixed(1) : 0) + ' %) byPhase=' + JSON.stringify(byPhase) + ' paintsByPhase=' + JSON.stringify(per) + ' first=' + JSON.stringify([...fl].sort((a, b) => a - b).slice(0, 8)));
  check('W1 COHERENT part-drawn paints over the session = 0 (flash.py\'s rule, recomputed here)', frames.length >= 300 ? fl.size === 0 : null, fl.size + ' of ' + frames.length + ' paints');
  // W2 scene state per render
  let dips = 0; for (let i = 1; i < R.length - 1; i++) if (R[i].tris !== R[i - 1].tris && R[i].tris !== R[i + 1].tris && R[i - 1].tris === R[i + 1].tris) dips++;
  const tv = {}; R.forEach(r => { tv[r.tris] = (tv[r.tris] || 0) + 1; });
  console.log('§PAINT-W renders=' + R.length + ' triangleValues=' + JSON.stringify(tv) + ' oneRenderDips=' + dips);
  check('W2 SCENE every scene render draws the same triangles but at the commits (no 1-render dip)', R.length >= 300 ? dips === 0 && Object.keys(tv).length <= 3 : null, R.length + ' renders, values ' + JSON.stringify(tv));
  check('W3 AA KEPT the page paints through its anti-aliased target (samples > 0)', gl.paint ? (gl.paint.ok && gl.paint.samples > 0) : false, JSON.stringify(gl));
  check('no page errors', errs.length === 0, errs.slice(0, 2).join(' | '));
  if (fl.size) { fs.writeFileSync(path.join(OUT, 'flagged.json'), JSON.stringify([...fl].sort((a, b) => a - b).map(i => frames[i].file))); console.log('§PAINT-W frames kept for the flagged paints: ' + OUT); } else fs.rmSync(OUT, { recursive: true, force: true });
  console.log('W-PAINT-COHERENCE (Duplex, GL=' + GL + '): ' + pass + ' PASS / ' + fail + ' FAIL / ' + inc + ' INCONCLUSIVE');
  process.exit(fail || inc ? 1 : 0);
})().catch(e => { console.log('§PAINT-W FATAL ' + (e && e.stack)); process.exit(1); });
