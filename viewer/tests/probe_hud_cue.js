// ⚠ DO NOT REMOVE — PROBE P-HUD-CUE (the REAL page, not a unit witness) for bim-compiler prompts/HUD_GLASSES_CUES.md "Step 1 BUILD NOTES". READ ITS OUTPUT (and viewer/tests/probe_hud_cue.log); the exit code is not evidence.
// The real viewer/viewer.html on the HHS Office building, headless desktop 1400x900, software GL, service worker blocked, `?hud=1`. A headless browser has no speech recogniser: Talk's voice is the documented test
//   seam `window.__findTalkTest` (set BEFORE load; never in production); the category is SAID through voice.js's own final() exactly as probe_find_talk.js does, so Find's own select runs.
// ISSUES THIS PROVES OR DISPROVES (W-HUD-CUE judges the maths; this judges that the PAGE feeds it the right pose + target and shows the result):
//   P1  off by default (no ?hud=1: no overlay, no module request, no APP.hudCue); on: a hidden #hud-cue that is NOT a .bim-panel, no cue while nothing is selected
//   P2  a category SAID through Talk -> the cue's arrowDeg / distanceM == independent maths from the selection's centroid (SQL over the guids Find selected, in node) and the camera pose read raw from the page
//   P3  the camera turned +90 then -90 (view direction about the vertical, position fixed) -> the heading moves by 90 and arrowDeg moves by the opposite, == independent maths each time
//   P4  the overlay text / arrow rotation == the last §HUD_CUE line's values (the log is the cue)
//   P5  idle 3 s: ticks run, 0 repaints, 0 emits (nothing new per frame unless changed)
//   P6  a different category TAPPED -> the target moved to its centroid
//   P7  walk mode (A.setWalkAnchor, the real start) + a synthetic deviceorientation turn -> pose=walk, arrowDeg follows the camera yaw the walk drives
//   P8  0 page errors; module bytes
//   P9  perf: draw calls / triangles / geometries before vs after the module loads over a 1,500-element selection (equal: the overlay is DOM), heap after a forced GC, the centroid's own ms, one steady tick's ms
//   P10b the camera lifted (found in node) until a 3D rule would name ANOTHER element than the horizontal one: the cue still names the horizontal nearest
//   P10 (Step 1b) walk mode + "Level 2" SAID: the cue's target == the NEAREST Level 2 element (SQL over the selected guids' centres + the raw pose; horizontal), its guid / distance / arrow / class label, `target=nearest` in the log; P7 repeats it over the device turn
//   RED CONTROLS on the served hud_cue.js (each must make a check FAIL): heading sign flipped -> P2/P3; centroid = the first element only -> P2; nearest in 3D -> P7/P10; the farthest element -> P7/P10.
// RUN: ln -s ~/bim-ootb/node_modules node_modules (worktree); node viewer/tests/probe_hud_cue.js
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.png': 'image/png' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_hud_cue.log'), out = [];
const MUTS = { nearest3d: [['i = c && c.ids.length ? nearestIndex(o.pose, c.xs, c.ys) : -1;', 'i = c && c.ids.length ? (function () { var b = -1, bd = Infinity, k; for (k = 0; k < c.xs.length; k++) { var dx = c.xs[k] - o.pose.x, dy = c.ys[k] - o.pose.y, dz = c.zs[k] - (o.pose.z || 0), d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; b = k; } } return b; })() : -1;']], farthest: [['if (d < bd) { bd = d; best = i; }', 'if (best < 0 || d > bd) { bd = d; best = i; }']], headSign: [['lastHeading = Math.atan2(dir.x, -dir.z)', 'lastHeading = -Math.atan2(dir.x, -dir.z)']], firstOnly: [['var ids = Array.from(set),', 'var ids = Array.from(set).slice(0, 1),']] };
let MUT = null, base1 = [], perfOk = false;
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const wrap = a => { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; };
const INIT = () => {
  window.__said = []; window.__stub = { listening: false, cb: null };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; window.__stub.listening = true; }, stop() { window.__stub.listening = false; }, setPhrases: async () => {}, level: () => 0.5 } };
};
let DBF = path.join(ROOT, DB); if (!fs.existsSync(DBF) || fs.statSync(DBF).size < 4096) DBF = path.join(os.homedir(), 'bim-ootb', DB);
(async () => {
  let initSqlJs; try { initSqlJs = require(path.join(ROOT, 'node_modules/sql.js')); } catch (e) { S('§P-HUD-CUE INCONCLUSIVE SETUP sql.js not found (ln -s ~/bim-ootb/node_modules node_modules): ' + e.message); process.exitCode = 2; return; }
  const SQL = await initSqlJs(), truth = new SQL.Database(new Uint8Array(fs.readFileSync(DBF)));
  const centroid = guids => { let sx = 0, sy = 0, sz = 0, n = 0; for (let i = 0; i < guids.length; i += 400) { const ch = guids.slice(i, i + 400), r = truth.exec('SELECT SUM(center_x),SUM(center_y),SUM(center_z),COUNT(*) FROM element_transforms WHERE center_x IS NOT NULL AND guid IN (' + ch.map(() => '?').join(',') + ')', ch)[0].values[0]; if (r[3]) { sx += r[0]; sy += r[1]; sz += r[2]; n += r[3]; } } return n ? { x: sx / n, y: sy / n, z: sz / n, n } : null; };
  const reqs = [];
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); reqs.push(p); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } if (MUT && /\/viewer\/hud_cue\.js$/.test(p)) { const src = String(b); b = Buffer.from(MUTS[MUT].reduce((a, [x, t]) => a.replace(x, t), src)); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
  const loaded = pg => pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false);
  const waitLoaded = async pg => { for (let i = 0; i < 3000 && !(await loaded(pg)); i++) await sleep(100); };
  // the raw camera + offset the page holds, turned into the cue's inputs here in node (no viewer function used)
  const rawPose = pg => pg.evaluate(() => { const c = APP.camera, d = c.getWorldDirection(new THREE.Vector3()), off = APP.modelOffset; return { px: c.position.x + off.x, py: -c.position.z + off.y, pz: c.position.y + off.z, dx: d.x, dz: d.z, walk: !!APP.walkModeActive }; });
  const expectOf = (rp, cen) => { const head = Math.atan2(rp.dx, -rp.dz) * 180 / Math.PI, vx = cen.x - rp.px, vy = cen.y - rp.py, bearing = Math.atan2(vx, vy) * 180 / Math.PI; return { head, arrow: wrap(bearing - head), dist: Math.hypot(vx, vy) }; };
  // the camera is still easing after a Find zoom: wait until its position + view direction are equal on 3 reads 300 ms apart (the cue must then settle on them)
  const settleCam = async pg => { let prev = '', same = 0; for (let i = 0; i < 100 && same < 3; i++) { await sleep(300); const k = JSON.stringify(await rawPose(pg)); same = k === prev ? same + 1 : 0; prev = k; } };
  const guidsOf = pg => pg.evaluate(() => { const s = APP.findSelection(); return { guids: s.set ? [...s.set] : [], label: s.label }; });
  const waitCue = async (pg, pred, ms = 8000) => { for (let i = 0; i < ms / 100; i++) { const c = await pg.evaluate(() => APP.hudCue()); if (c && pred(c)) return c; await sleep(100); } return await pg.evaluate(() => APP.hudCue()); };
  const turnView = (pg, deg) => pg.evaluate(d => { const c = APP.camera, t = APP.controls.target, v = t.clone().sub(c.position), a = -d * Math.PI / 180, x = v.x * Math.cos(a) + v.z * Math.sin(a), z = -v.x * Math.sin(a) + v.z * Math.cos(a); t.set(c.position.x + x, t.y, c.position.z + z); APP.controls.update(); }, deg);
  const heapOf = pg => pg.evaluate(() => ({ heap: performance.memory ? performance.memory.usedJSHeapSize : null, calls: APP.renderer.info.render.calls, tris: APP.renderer.info.render.triangles }));

  // ---- one full drive; returns [[id, ok, msg]] so the red controls can re-judge the same checks ----
  async function drive(mut) {
    MUT = mut; const R = [], ck = (id, ok, m) => { R.push([id, ok, m]); if (!mut) S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
    const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await ctx.addInitScript(INIT);
    const pg = await ctx.newPage(), errs = [], hud = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§HUD_CUE/.test(t)) hud.push(t); }); pg.on('dialog', d => d.dismiss());
    await pg.goto(o + '/viewer/viewer.html?db=' + DB + '&hud=1', { waitUntil: 'domcontentloaded', timeout: 120000 }); await waitLoaded(pg);
    for (let i = 0; i < 100 && !(await pg.evaluate(() => typeof APP.hudCue === 'function')); i++) await sleep(100);
    const p1 = await pg.evaluate(() => { const b = document.getElementById('hud-cue'); return { has: !!b, bim: !!b && (b.classList.contains('bim-panel') || !!b.closest('.bim-panel')), shown: !!b && getComputedStyle(b).display !== 'none', cue: APP.hudCue(), fn: typeof APP.hudCue }; });
    ck('P1b', p1.fn === 'function' && p1.has && !p1.bim && !p1.shown && p1.cue === null, 'with ?hud=1: APP.hudCue() is ' + p1.fn + ', #hud-cue mounted, hidden, not a .bim-panel (' + p1.bim + '), no cue while nothing is selected (' + JSON.stringify(p1.cue) + ')');
    // say a category through Talk
    await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
    await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200); await sleep(1500);
    await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100);
    const cats = await pg.evaluate(() => APP.findCategories().map(c => ({ mode: c.mode, value: c.value, label: c.label })));
    const storeys = cats.filter(c => c.mode === 'storey' || /^level/i.test(c.label)); const c1 = storeys[1] || storeys[0] || cats[0], c2 = storeys.find(c => c.label !== c1.label) || cats.find(c => c.label !== c1.label);
    await pg.evaluate(() => { window.__selTok = APP.findSelection().set; }); await pg.evaluate(l => window.__stub.cb.final(l), c1.label);
    for (let i = 0; i < 100 && !(await pg.evaluate(() => APP.findSelection().set !== window.__selTok)); i++) await sleep(150); await pg.evaluate(() => APP.findSelection().ready);
    await waitCue(pg, c => !!c); await settleCam(pg); const sel1 = await guidsOf(pg), cen1 = centroid(sel1.guids), rp1 = await rawPose(pg), ex1 = expectOf(rp1, cen1);
    const cue1 = await waitCue(pg, c => Math.abs(wrap(c.arrowDeg - ex1.arrow)) <= 0.15 && Math.abs(c.distanceM - ex1.dist) <= 0.15, 4000);
    S((mut ? '[mut ' + mut + '] ' : '') + '§P-HUD-CUE said "' + c1.label + '" -> selection ' + sel1.guids.length + ' elements, label "' + sel1.label + '" · centroid(SQL) ' + [cen1.x, cen1.y, cen1.z].map(v => v.toFixed(2)).join(',') + ' · cue ' + JSON.stringify(cue1));
    const okA = !!cue1 && Math.abs(wrap(cue1.arrowDeg - ex1.arrow)) <= 0.15 && Math.abs(cue1.distanceM - ex1.dist) <= 0.15;
    ck('P2', okA && cue1.pose === 'camera', 'said category -> cue arrowDeg ' + (cue1 && cue1.arrowDeg) + ' (want ' + ex1.arrow.toFixed(2) + ') distanceM ' + (cue1 && cue1.distanceM) + ' (want ' + ex1.dist.toFixed(2) + ') from the SQL centroid of the ' + sel1.guids.length + ' selected guids + the raw camera; pose=' + (cue1 && cue1.pose) + ' heading ' + ex1.head.toFixed(1));
    ck('P2b', !!cue1 && /^storey/.test(cue1.target.kind) && cue1.label.split(' ').length <= 3 && cue1.label === sel1.label.replace(/^[A-Za-z_]+:/, '').trim().split(/\s+/).slice(0, 3).join(' '), 'target ' + JSON.stringify(cue1 && cue1.target) + ' label "' + (cue1 && cue1.label) + '" == the selection label\'s own words (<= 3), from "' + sel1.label + '"');
    // turn the view
    const seq = [];
    for (const [step, name] of [[90, 'P3a +90'], [-90, 'P3b -90 (back)'], [-90, 'P3c -90 (left)']]) {
      const prevCue = await pg.evaluate(() => APP.hudCue()), prevRp = await rawPose(pg), prevEx = expectOf(prevRp, cen1);
      await turnView(pg, step); await sleep(100);
      const rp = await rawPose(pg), ex = expectOf(rp, cen1), cue = await waitCue(pg, c => Math.abs(wrap(c.arrowDeg - ex.arrow)) <= 1.5, 4000);
      const dHead = wrap(ex.head - prevEx.head), dArr = cue && prevCue ? wrap(cue.arrowDeg - prevCue.arrowDeg) : NaN;
      ck(name, !!cue && Math.abs(Math.abs(dHead) - 90) <= 1.5 && Math.abs(wrap(dArr + dHead)) <= 0.4 && Math.abs(wrap(cue.arrowDeg - ex.arrow)) <= 0.15 && Math.abs(rp.px - prevRp.px) < 1e-6,
        'view turned ' + step + ' deg (position fixed): heading ' + prevEx.head.toFixed(1) + ' -> ' + ex.head.toFixed(1) + ' (delta ' + dHead.toFixed(1) + '), arrowDeg ' + (prevCue && prevCue.arrowDeg) + ' -> ' + (cue && cue.arrowDeg) + ' (delta ' + (isNaN(dArr) ? 'NaN' : dArr.toFixed(1)) + ' = -heading delta), want ' + ex.arrow.toFixed(2));
      seq.push(dArr);
    }
    // P4 the overlay IS the log
    const last = hud.filter(l => /arrowDeg=/.test(l)).pop() || '', m = /arrowDeg=(\S+) distanceM=(\S+) dzM=\S+ label="([^"]*)" pose=(\w+) target=(\w+) id=(\S+)/.exec(last) || [];
    const dom = await pg.evaluate(() => { const b = document.getElementById('hud-cue'), r = b.getBoundingClientRect(); return { shown: getComputedStyle(b).display !== 'none', dist: document.getElementById('hud-cue-dist').textContent, label: document.getElementById('hud-cue-label').textContent, rot: document.getElementById('hud-cue-arrow').style.transform, inView: r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; });
    const dm = Number(m[2]), wantTxt = dm >= 1000 ? (dm / 1000).toFixed(1) + ' km' : (dm < 10 ? dm.toFixed(1) : String(Math.round(dm))) + ' m';
    ck('P4', !!m[0] && dom.shown && dom.inView && dom.dist === wantTxt && dom.label === m[3] && dom.rot === 'rotate(' + m[1] + 'deg)', 'overlay shows "' + dom.dist + '" / "' + dom.label + '" / ' + dom.rot + ' == the last §HUD_CUE (' + last.replace(/^.*§HUD_CUE /, '') + ') · in the viewport ' + dom.inView);
    ck('P4b', hud.filter(l => /arrowDeg=/.test(l)).length >= 4 && hud.every(l => !/NaN|undefined/.test(l)), '§HUD_CUE lines so far: ' + hud.filter(l => /arrowDeg=/.test(l)).length + ' (target change + three turns), none NaN/undefined');
    // P5 idle
    const st0 = await pg.evaluate(() => APP.hudCueStats()); await pg.evaluate(() => { window.__mut = 0; window.__mo = new MutationObserver(r => { window.__mut += r.length; }); window.__mo.observe(document.getElementById('hud-cue'), { subtree: true, childList: true, attributes: true, characterData: true }); });
    const hudN0 = hud.length; await sleep(3000); const st1 = await pg.evaluate(() => APP.hudCueStats()), nmut = await pg.evaluate(() => { window.__mo.disconnect(); return window.__mut; });
    ck('P5', st1.ticks - st0.ticks >= 10 && st1.emits === st0.emits && nmut === 0 && hud.length === hudN0, 'idle 3 s: ticks +' + (st1.ticks - st0.ticks) + ', emits +' + (st1.emits - st0.emits) + ', DOM mutations ' + nmut + ', new §HUD_CUE lines ' + (hud.length - hudN0));
    // P6 another category TAPPED (the tree row) -> a new target
    await pg.evaluate(() => document.getElementById('find-mode-find').click()); await sleep(200);
    const tapped = await pg.evaluate(c => { window.__selTok = APP.findSelection().set; if (APP._setTreeMode) APP._setTreeMode(c.mode); const row = [...document.querySelectorAll('[data-find-parent]')].find(r => r.getAttribute('data-find-parent') === c.value); if (!row) return false; row.querySelector('span:nth-child(2)').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, pointerType: 'mouse', button: 0 })); return true; }, c2);
    for (let i = 0; i < 100 && tapped && !(await pg.evaluate(() => APP.findSelection().set !== window.__selTok)); i++) await sleep(150); await pg.evaluate(() => APP.findSelection().ready);
    await settleCam(pg); const sel2 = await guidsOf(pg), cen2 = centroid(sel2.guids), rp2 = await rawPose(pg), ex2 = expectOf(rp2, cen2), cue2 = await waitCue(pg, c => (c.label !== cue1.label || c.target.id !== cue1.target.id) && Math.abs(wrap(c.arrowDeg - ex2.arrow)) <= 0.15 && Math.abs(c.distanceM - ex2.dist) <= 0.15, 4000);
    ck('P6', tapped && sel2.guids.length > 0 && !!cue2 && cue2.label !== cue1.label && Math.abs(wrap(cue2.arrowDeg - ex2.arrow)) <= 0.15 && Math.abs(cue2.distanceM - ex2.dist) <= 0.15, 'tapped "' + c2.label + '" -> ' + sel2.guids.length + ' elements; cue ' + JSON.stringify(cue2 && { a: cue2.arrowDeg, d: cue2.distanceM, l: cue2.label }) + ' want ' + ex2.arrow.toFixed(2) + ' / ' + ex2.dist.toFixed(2) + ' (the first target was "' + cue1.label + '")');
    // P7 walk mode: the real start, then a synthetic device turn (the sensor is the only thing simulated). Step 1b: in walk mode the target is the NEAREST selected element (horizontal, SQL + maths over the selected guids), labelled by its class
    const classWords = c => String(c || '').replace(/^Ifc/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').trim().split(/\s+/).slice(0, 3).join(' ');
    const nearestOf = (guids, rp) => { let best = null; for (let i = 0; i < guids.length; i += 400) { const ch = guids.slice(i, i + 400), r = truth.exec('SELECT t.guid, t.center_x, t.center_y, t.center_z, m.ifc_class FROM element_transforms t JOIN elements_meta m ON m.guid = t.guid WHERE t.center_x IS NOT NULL AND t.center_y IS NOT NULL AND t.guid IN (' + ch.map(() => '?').join(',') + ')', ch)[0];
      (r ? r.values : []).forEach(v => { const d = Math.hypot(v[1] - rp.px, v[2] - rp.py); if (!best || d < best.d) best = { guid: v[0], x: v[1], y: v[2], z: v[3], cls: v[4], d }; }); } return best; };
    const walkNear = (cue, rp, guids, hudLog) => { const nb = nearestOf(guids, rp), ex = nb && expectOf(rp, nb), cen = centroid(guids), dc = Math.hypot(cen.x - rp.px, cen.y - rp.py);
      const okN = !!cue && !!nb && cue.pose === 'walk' && cue.mode === 'nearest' && cue.target.kind === 'item' && cue.target.id === nb.guid && Math.abs(cue.distanceM - nb.d) <= 0.15 && Math.abs(wrap(cue.arrowDeg - ex.arrow)) <= 0.15 && cue.label === classWords(nb.cls) && /target=nearest/.test(hudLog || '');
      return { okN, nb, dc, msg: 'walk: ' + guids.length + ' selected; nearest by SQL = ' + (nb && nb.guid.slice(0, 8)) + ' (' + (nb && nb.cls) + ', ' + (nb && nb.d.toFixed(2)) + ' m horizontal; the centroid is ' + dc.toFixed(2) + ' m away) · cue target ' + JSON.stringify(cue && cue.target) + ' mode ' + (cue && cue.mode) + ' label "' + (cue && cue.label) + '" (want "' + (nb && classWords(nb.cls)) + '") distanceM ' + (cue && cue.distanceM) + ' arrowDeg ' + (cue && cue.arrowDeg) + ' (want ' + (ex && ex.arrow.toFixed(2)) + ')' }; };
    let walkOk = false, walkMsg = 'not run';
    if (!mut || /^(nearest3d|farthest)$/.test(mut)) {
      await pg.evaluate(() => { const p = document.getElementById('walk-anchor-prompt'); if (p) p.style.display = 'none'; APP.setWalkAnchor(); });
      await sleep(600);
      // software GL renders slowly with a big selection lit: the walk's quaternion is set per FRAME from the cached sensor event, so wait until the camera heading stops moving (3 equal reads) after each event
      const headOf = async () => { const r = await rawPose(pg); return Math.atan2(r.dx, -r.dz) * 180 / Math.PI; };
      const fire = async a => { await pg.evaluate(al => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: al, beta: 90, gamma: 0, absolute: false })), a); let prev = NaN, same = 0; for (let i = 0; i < 100 && same < 3; i++) { await sleep(300); const h = await headOf(); same = Math.abs(h - prev) < 0.01 ? same + 1 : 0; prev = h; } };
      await fire(10); await fire(30); await fire(100);
      const rw1 = await rawPose(pg), s7 = await guidsOf(pg), cw1 = await waitCue(pg, c => c.pose === 'walk' && c.mode === 'nearest' && Math.abs(c.distanceM - (nearestOf(s7.guids, rw1) || { d: -9 }).d) <= 0.15, 5000);
      await fire(190);
      const rw2 = await rawPose(pg), exw1 = expectOf(rw1, nearestOf(s7.guids, rw1)), cw2 = await waitCue(pg, c => c.pose === 'walk' && Math.abs(wrap(c.arrowDeg - expectOf(rw2, nearestOf(s7.guids, rw2)).arrow)) <= 1.5, 5000);
      const exw2 = expectOf(rw2, nearestOf(s7.guids, rw2)), dh = wrap(exw2.head - exw1.head), da = cw1 && cw2 ? wrap(cw2.arrowDeg - cw1.arrowDeg) : NaN;
      const w1 = walkNear(cw1, rw1, s7.guids, hud.filter(l => /pose=walk/.test(l)).slice(-2).join(' ')), w2 = walkNear(cw2, rw2, s7.guids, hud.filter(l => /pose=walk/.test(l)).slice(-1).join(' '));
      walkOk = rw1.walk && w1.okN && w2.okN && Math.abs(dh) > 30 && Math.abs(wrap(da + dh)) <= 0.4;
      walkMsg = 'walkModeActive ' + rw1.walk + ' · device alpha 100 -> 190: heading ' + exw1.head.toFixed(1) + ' -> ' + exw2.head.toFixed(1) + ' (delta ' + dh.toFixed(1) + '), arrowDeg ' + (cw1 && cw1.arrowDeg) + ' -> ' + (cw2 && cw2.arrowDeg) + ' (delta ' + (isNaN(da) ? 'NaN' : da.toFixed(1)) + ' = -heading delta) · ' + w1.msg;
      ck('P7', walkOk, walkMsg);
      // P10 walk mode + "Level 2" SAID through Talk: the selection becomes Level 2; the cue's target == the nearest Level 2 element by SQL + maths; the label names it; the camera-mode centroid is NOT the target
      await pg.evaluate(() => window.__stub.cb.final('stop')); await pg.evaluate(() => { window.__selTok = APP.findSelection().set; }); await pg.evaluate(l => window.__stub.cb.final(l), c1.label);   // 'stop' first: the voice walk offers choices after every answer and hears only the offered one (NL_VOICE D2)
      for (let i = 0; i < 100 && !(await pg.evaluate(() => APP.findSelection().set !== window.__selTok)); i++) await sleep(150); await pg.evaluate(() => APP.findSelection().ready); await settleCam(pg);
      const s10 = await guidsOf(pg), rw3 = await rawPose(pg), nb3 = nearestOf(s10.guids, rw3), cw3 = await waitCue(pg, c => !!nb3 && c.pose === 'walk' && c.target.id === nb3.guid && Math.abs(c.distanceM - nb3.d) <= 0.15, 6000), w3 = walkNear(cw3, rw3, s10.guids, hud.filter(l => /pose=walk/.test(l)).slice(-1).join(' '));
      ck('P10', rw3.walk && s10.guids.length > 0 && s10.label.replace(/^[A-Za-z_]+:/, '') === c1.label && w3.okN, 'walk mode, "' + c1.label + '" said: ' + w3.msg + ' (label of the selection "' + s10.label + '" is NOT the cue label)');
      // P10b the HEIGHT must not matter: put the walk camera where a 3D rule would name ANOTHER element than the horizontal one (found in node over the same SQL centres: a grid of poses over the selection's extent at several heights), then the cue must still name the HORIZONTAL nearest
      { const pts = []; for (let k = 0; k < s10.guids.length; k += 400) { const ch = s10.guids.slice(k, k + 400), r = truth.exec('SELECT guid, center_x, center_y, center_z FROM element_transforms WHERE center_x IS NOT NULL AND center_y IS NOT NULL AND guid IN (' + ch.map(() => '?').join(',') + ')', ch)[0]; (r ? r.values : []).forEach(v => pts.push({ g: v[0], x: v[1], y: v[2], z: v[3] || 0 })); }
        const xs = pts.map(p => p.x), ys = pts.map(p => p.y), zs = pts.map(p => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), z0 = Math.min(...zs), z1 = Math.max(...zs);
        const win = (px, py, pz) => { let h = null, t = null; for (const p of pts) { const d2 = Math.hypot(p.x - px, p.y - py), d3 = Math.hypot(p.x - px, p.y - py, p.z - pz); if (!h || d2 < h.d) h = { g: p.g, d: d2 }; if (!t || d3 < t.d) t = { g: p.g, d: d3 }; } return { h, t }; };
        let pick = null; for (const pz of [z1 + 6, z0 - 6, (z0 + z1) / 2]) { for (let a = 0; a <= 8 && !pick; a++) for (let b = 0; b <= 8 && !pick; b++) { const px = x0 - 6 + (x1 - x0 + 12) * a / 8, py = y0 - 6 + (y1 - y0 + 12) * b / 8, w = win(px, py, pz); if (w.h.g !== w.t.g) pick = { px, py, pz, w }; } if (pick) break; }
        if (pick) await pg.evaluate(p => { const c = APP.ifc2three(p.px, p.py, p.pz); APP.camera.position.set(c.x, c.y, c.z); APP.camera.updateMatrixWorld(); }, pick);
        await sleep(300); const rp4 = await rawPose(pg), nb4 = nearestOf(s10.guids, rp4), t34 = (() => { let b = null; pts.forEach(p => { const d = Math.hypot(p.x - rp4.px, p.y - rp4.py, p.z - rp4.pz); if (!b || d < b.d) b = { g: p.g, d }; }); return b; })(), cw4 = await waitCue(pg, c => !!nb4 && c.pose === 'walk' && c.target.id === nb4.guid && Math.abs(c.distanceM - nb4.d) <= 0.15, 6000), w4 = walkNear(cw4, rp4, s10.guids, hud.filter(l => /pose=walk/.test(l)).slice(-1).join(' '));
        ck('P10b', !!pick && !!nb4 && !!t34 && nb4.guid !== t34.g && w4.okN && cw4.target.id !== t34.g, 'walk camera placed at IFC (' + (pick && [pick.px, pick.pz].map(v => v.toFixed(1)).join(', z ')) + '): the HORIZONTAL nearest is ' + (nb4 && nb4.guid) + ' (' + (nb4 && nb4.d.toFixed(2)) + ' m), a 3D rule would name ' + (t34 && t34.g) + ' (' + (t34 && t34.d.toFixed(2)) + ' m in 3D) -> different ' + (nb4 && t34 && nb4.guid !== t34.g) + ' · ' + w4.msg); }
    }
    // P8 perf + errors
    const st = await pg.evaluate(() => APP.hudCueStats());
    if (!mut) S('§HUD_CUE_SIZE hud_cue.js ' + fs.statSync(path.join(ROOT, 'viewer/hud_cue.js')).size + ' B (lazy: fetched only with ?hud=1) · ticks=' + st.ticks + ' emits=' + st.emits + ' in this drive; the module\'s own cost is the P9 line');
    ck('P8', errs.length === 0, 'page errors: ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
    await ctx.close(); return R;
  }

  // ---- P1a off by default ----
  { MUT = null; reqs.length = 0; const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); const pg = await ctx.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e.message)));
    await pg.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 }); await waitLoaded(pg); await sleep(1500);
    const off = await pg.evaluate(() => ({ el: !!document.getElementById('hud-cue'), fn: typeof APP.hudCue, setup: typeof window.setupHudCue }));
    const asked = reqs.filter(p => /hud_cue\.js/.test(p)).length, ph = await heapOf(pg);
    const c = !off.el && off.fn === 'undefined' && off.setup === 'undefined' && asked === 0; S((c ? 'PASS ' : 'FAIL ') + 'P1a without ?hud=1: #hud-cue ' + off.el + ', APP.hudCue ' + off.fn + ', setupHudCue ' + off.setup + ', requests for hud_cue.js ' + asked + ' · baseline draws ' + ph.calls + ' heap ' + (ph.heap / 1048576).toFixed(1) + 'MB');
    S((errs.length === 0 ? 'PASS ' : 'FAIL ') + 'P1a-err page errors with the module off: ' + errs.length); base1 = [c, errs.length === 0]; await ctx.close(); }
  // ---- P9 perf: the module's own cost. The page is loaded WITHOUT ?hud=1, a category is selected by the finger path, then APP.lazy('hudcue') (what ?hud=1 runs) loads it; a CDP garbage collection before each read, a forced frame for the draw count ----
  { MUT = null; const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); const pg = await ctx.newPage(), errs = [];
    const cl = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('dialog', d => d.dismiss()); pg.on('console', m => { if (/§HUD_CUE_CENTROID/.test(m.text())) cl.push(m.text()); });
    await pg.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 }); await waitLoaded(pg);
    await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => typeof APP.findCategoryTap === 'function')); i++) await sleep(200);
    const cat = await pg.evaluate(() => APP.findCategories().filter(c => /^level/i.test(c.label))[0]); await pg.evaluate(c => { window.__selTok = APP.findSelection().set; APP.findCategoryTap(c); }, cat);
    for (let i = 0; i < 100 && !(await pg.evaluate(() => APP.findSelection().set !== window.__selTok)); i++) await sleep(150); await pg.evaluate(() => APP.findSelection().ready); await settleCam(pg); await sleep(1500);
    const cdp = await ctx.newCDPSession(pg);
    const meas = async () => { await cdp.send('HeapProfiler.collectGarbage'); return pg.evaluate(() => { APP.renderer.info.reset && APP.renderer.info.reset(); APP.renderer.render(APP.scene, APP.camera); return { heap: performance.memory.usedJSHeapSize, calls: APP.renderer.info.render.calls, tris: APP.renderer.info.render.triangles, geos: APP.renderer.info.memory.geometries }; }); };
    const m0 = await meas(); const t0 = Date.now(); await pg.evaluate(() => APP.lazy('hudcue')); const cue = await waitCue(pg, c => !!c, 8000), loadMs = Date.now() - t0; await sleep(1500); const m1 = await meas(), st = await pg.evaluate(() => APP.hudCueStats());
    const dH = (m1.heap - m0.heap) / 1024, tk = await pg.evaluate(() => { const t = performance.now(); for (let i = 0; i < 200; i++) APP.hudCueTick(); return (performance.now() - t) / 200; });
    S((cue && m0.calls === m1.calls && m0.tris === m1.tris && m0.geos === m1.geos && errs.length === 0 ? 'PASS ' : 'FAIL ') + 'P9 module cost with a ' + (await pg.evaluate(() => APP.findSelection().set.size)) + '-element selection: draw calls ' + m0.calls + ' -> ' + m1.calls + ', triangles ' + m0.tris + ' -> ' + m1.tris + ', geometries ' + m0.geos + ' -> ' + m1.geos + ' (verts added 0: the overlay is DOM) · heap ' + (m0.heap / 1048576).toFixed(1) + ' -> ' + (m1.heap / 1048576).toFixed(1) + ' MB (delta ' + dH.toFixed(0) + ' KB incl. the module, the overlay and the centroid memo) · load+first cue ' + loadMs + ' ms (software-GL frames are seconds long here, so this is frame latency, not module work) · ' + (cl[0] || 'no centroid line') + ' · steady tick (memoised centroid, pose read, cue, no emit) ' + tk.toFixed(3) + ' ms · cue ' + JSON.stringify(cue && { a: cue.arrowDeg, d: cue.distanceM, l: cue.label }) + ' · ticks ' + st.ticks + ' emits ' + st.emits + ' · page errors ' + errs.length);
    perfOk = !!cue && m0.calls === m1.calls && m0.tris === m1.tris && m0.geos === m1.geos && errs.length === 0; await ctx.close(); }
  const R0 = await drive(null);
  const failedBase = R0.filter(r => !r[1]).length + base1.filter(x => !x).length + (perfOk ? 0 : 1);
  // ---- red controls ----
  let redOk = 0; const REDS = [['headSign', 'heading sign flipped (served hud_cue.js)', ['P2', 'P3a', 'P3b', 'P3c']], ['firstOnly', 'centroid = the first selected element only', ['P2']], ['nearest3d', 'nearest computed in 3D (height counted)', ['P7', 'P10', 'P10b']], ['farthest', 'the FARTHEST selected element instead of the nearest', ['P7', 'P10', 'P10b']]];
  for (const [mut, what, ids] of REDS) { const Rm = await drive(mut), red = Rm.filter(r => ids.includes(r[0]) && !r[1]).map(r => r[0]); const det = red.length > 0; if (det) redOk++;
    S((det ? 'PASS' : 'FAIL') + ' RED ' + mut + ' (' + what + '): ' + (det ? 'FAILS as it must — ' + red.join(',') + ' red' : 'the probe stayed GREEN on ' + ids.join('/') + ': it cannot see this defect')); }
  const checks = R0.length + base1.length + 1, verdict = checks < 15 ? 'INCONCLUSIVE' : (failedBase || redOk < REDS.length) ? 'FAIL' : 'PASS';
  S('§P-HUD-CUE checks=' + checks + ' fail=' + failedBase + ' red_controls_caught=' + redOk + '/' + REDS.length + ' verdict=' + verdict);
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = verdict === 'PASS' ? 0 : verdict === 'FAIL' ? 1 : 2;
})().catch(e => { console.log('§P-HUD-CUE ERROR ' + (e && e.stack || e)); process.exit(2); });
