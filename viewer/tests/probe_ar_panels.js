// ⚠ DO NOT REMOVE — PROBE P-AR-PANELS (the REAL page, phone context) for prompts/NLP_GUIDED_CATEGORIES.md "M15 build spec". READ ITS OUTPUT (and probe_ar_panels.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: on a phone, walking there in AR, the clash list and the steps box COVER the building (measured before: 0.172 of the screen free, 0.11 of the middle band).
//   They must rest as one line each with a handle that brings the full content back. SIMULATED: the voice's final() (window.__findTalkTest), touch input (CDP). Not measured: a real phone.
// RUN: node viewer/tests/probe_ar_panels.js   (headless Chromium, software GL, service worker blocked). MUT (served source, each must FAIL its check): noPeek -> V1 · tapCloses -> V5 · staleLine -> V6
//   + M13 (V10-V12): walk there frames the whole path first, "yes" drops in. MUT walkAtOnce -> V10
// VERDICT: §P-AR-PANELS checks=<n> fail=<n> red=<k>/4 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_ar_panels.log'), out = [];
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const MUTS = {
  noPeek: { file: '/viewer/find_talk.js', subs: [["var f = clashFrame(rows[0]); if (A.peekClashList) A.peekClashList();", "var f = clashFrame(rows[0]);"]] },
  tapCloses: { file: '/viewer/panels.js', subs: [["if (top && top.el._peek && top.el._peek.min()) return;", ""]] },
  walkAtOnce: { file: '/viewer/find_talk.js', subs: [["A._walkThere.pending = true; return { ok: true, steps: r.steps.length };", ""]] },
  staleLine: { file: '/viewer/panels.js', subs: [["new MutationObserver(paint).observe(", "new MutationObserver(function () {}).observe("]] } };
let MUT = null, MUTAPPLIED = false;
const INIT = () => {
  window.__said = []; window.__stub = { cb: null }; window.__pushes = [];
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async p => { window.__phr = p; }, level: () => 0.5 } };
};
const PHONE = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' };
const DESK = { viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' };
async function open(br, o, opts) {
  const ctx = await br.newContext(opts); await ctx.addInitScript(INIT); const pg = await ctx.newPage(), errs = [], logs = [];
  pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => logs.push(m.text()));
  await pg.goto(o + '/viewer/viewer.html?db=' + DB + '&hud=1', { waitUntil: 'domcontentloaded', timeout: 180000 });
  for (let i = 0; i < 1500; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false && APP.hudCue)).catch(() => false)) break; await sleep(200); }
  await sleep(3000);
  if (!(await pg.evaluate(() => !!window.__stub.cb))) {
    await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
    await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
    await pg.evaluate(() => { if (!window.__stub.cb) document.getElementById('find-talk-pill').click(); }); for (let i = 0; i < 100 && !(await pg.evaluate(() => !!window.__stub.cb)); i++) await sleep(100); }
  const say = async t => { await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(t2 => window.__stub.cb.final(t2), t); };
  const waitSaid = async (re, n) => { for (let i = 0; i < (n || 600); i++) { if ((await pg.evaluate(() => window.__said.slice())).some(x => re.test(x))) return true; await sleep(100); } return false; };
  return { ctx, pg, errs, logs, say, waitSaid };
}
// what the person sees: sample points where the topmost element IS the 3D canvas
const cover = pg => pg.evaluate(() => { const W = innerWidth, H = innerHeight; let free = 0, mid = 0, midN = 0; for (let i = 0; i < 40; i++) for (let j = 0; j < 80; j++) { const x = (i + .5) * W / 40, y = (j + .5) * H / 80, c = document.elementFromPoint(x, y) === APP.canvas, m = y > H * .25 && y < H * .75; if (m) midN++; if (c) { free++; if (m) mid++; } } return { free: +(free / 3200).toFixed(3), mid: +(mid / midN).toFixed(3) }; });
const state = pg => pg.evaluate(() => { const A = APP, d = A._clashListDiv, g = document.getElementById('gothere-desc'), shown = e => !!e && e.getBoundingClientRect().height > 0, t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
  const list = d && d.isConnected ? { min: d.classList.contains('bim-peek-min'), h: Math.round(d.getBoundingClientRect().height), line: shown(d.querySelector('.bim-peek-line')) ? t(d.querySelector('.bim-peek-line')) : null,
    row: t(d.querySelector('[data-clash-idx="' + A._currentClashViewIdx + '"]')), idx: A._currentClashViewIdx, rows: [...d.querySelectorAll('[data-clash-idx]')].filter(shown).length } : null;
  const box = g && g.style.display !== 'none' ? { h: Math.round(g.getBoundingClientRect().height), line: shown(g.querySelector('.bim-peek-line')) ? t(g.querySelector('.bim-peek-line')) : null, steps: [...g.querySelectorAll('li')].filter(shown).length, all: g.querySelectorAll('li').length } : null;
  return { list, box, walk: !!A.walkModeActive, wt: !!A._walkThere, storey: A._walkThere && A._walkThere.r.storey }; });
async function touch(pg, ctx, x, y, dy) { const c = await ctx.newCDPSession(pg), p = yy => [{ x, y: yy }];
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: p(y) });
  for (let k = 1; dy && k <= 6; k++) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: p(y + dy * k / 6) }); await sleep(30); }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await sleep(700); }
const centre = (pg, sel) => pg.evaluate(s => { const e = typeof s === 'string' && s === 'list-grip' ? APP._clashListDiv.querySelector('.bim-peek-handle') : document.querySelector(s); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
async function scenario(br, o, mut) {
  MUT = mut; MUTAPPLIED = false; const R = { mut }; const P = await open(br, o, PHONE), { pg, ctx, say, waitSaid } = P;
  await say('clash'); await waitSaid(/Clash 1 of/, 1500); await waitSaid(/walk there/, 200); await sleep(1500);
  R.v1 = await state(pg); R.v1c = await cover(pg);
  await say('next'); await waitSaid(/walk there/, 300); await sleep(800); R.v6 = await state(pg);
  if (!R.v1.list.min) { R.applied = MUTAPPLIED; await ctx.close(); R.errs = P.errs; return R; }
  let g = await centre(pg, 'list-grip'); await touch(pg, ctx, g.x, g.y, -90); R.v3up = await state(pg);
  g = await centre(pg, 'list-grip'); await touch(pg, ctx, g.x, g.y, 90); R.v3down = await state(pg);
  await touch(pg, ctx, 200, 300, 0); R.v5 = await state(pg);
  if (!R.v5.list) { R.applied = MUTAPPLIED; await ctx.close(); R.errs = P.errs; return R; }
  const id = await pg.evaluate(async () => { await APP.lazy('gothere'); for (let i = 0; i < APP._currentClashes.length; i++) { const w = await APP.goThereWalk(APP._currentClashes[i]); APP.closeGoThereRoute('probe'); if (w.ok) return i; } return -1; });
  // V5's tap on the model also selects an element (its card opens, as with no panel at all): the person closes that card before walking
  if (await pg.evaluate(() => { const c = document.getElementById('info-panel-close'); return !!c && c.getBoundingClientRect().height > 0; })) { const x = await centre(pg, '#info-panel-close'); await touch(pg, ctx, x.x, x.y, 0); R.cardClosed = true; }
  R.routeRow = id; await pg.evaluate(() => { window.__said.length = 0; console.log('§PROBE_MARK V10 fly to the routable clash'); }); await pg.evaluate(i => APP._flyToClash(i), id); await waitSaid(/walk there/, 200);
  await pg.evaluate(() => console.log('§PROBE_MARK V10 say yes')); await say('yes'); for (let i = 0; i < 600 && !(await pg.evaluate(() => !!APP._walkThere)); i++) await sleep(100); await sleep(2500);
  // M13: the whole path first. Every drawn route point, projected by the page's camera, against the box above and the list line below
  const view = () => pg.evaluate(() => { const A = APP, g = document.getElementById('gothere-desc'), d = A._clashListDiv, v = new THREE.Vector3(); let n = 0, inb = 0; A.camera.updateMatrixWorld();
    const lo = g ? g.getBoundingClientRect().bottom : 0, hi = d ? d.getBoundingClientRect().top : innerHeight;
    A.scene.traverse(m => { if (!m.userData || m.userData._routeOwner !== 'gothere' || !m.geometry) return; const p = m.geometry.attributes.position; m.updateMatrixWorld(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).project(A.camera); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; n++; if (v.z < 1 && x >= 0 && x <= innerWidth && y >= lo && y <= hi) inb++; } });
    return { walk: !!A.walkModeActive, pending: !!(A._walkThere && A._walkThere.pending), n, inb, dist: A.camera.position.distanceTo(A.controls.target), said: window.__said.slice() }; });
  R.v10 = await view(); await say('no'); await sleep(500); await say('zoom in'); await sleep(1500); await say('stop'); await sleep(600); R.v11 = await view();
  await say('reset'); await sleep(900); await say('yes'); for (let i = 0; i < 200 && !(await pg.evaluate(() => APP.walkModeActive)); i++) await sleep(100); await sleep(1500);
  R.v12 = await pg.evaluate(() => { const A = APP, w = A._walkThere, q = A.three2ifc(A.camera.position.x, A.camera.position.y, A.camera.position.z); return { walk: !!A.walkModeActive, wt: !!w, m: w ? Math.hypot(q.ix - w.entrance.x, q.iy - w.entrance.y) : null }; });
  R.v2 = await state(pg); R.v2c = await cover(pg);
  if (R.v2.box) { let h = await centre(pg, '#gothere-desc .bim-peek-handle'); await touch(pg, ctx, h.x, h.y, 80); R.v4down = await state(pg);
    h = await centre(pg, '#gothere-desc .bim-peek-handle'); await touch(pg, ctx, h.x, h.y, -80); R.v4up = await state(pg); }
  await touch(pg, ctx, 200, 430, 0); R.v5b = await state(pg);
  if (!mut && R.v5b.list) { g = await centre(pg, 'list-grip'); await touch(pg, ctx, g.x, g.y + 14, 90); R.v8 = await state(pg); }
  R.errs = P.errs; R.applied = MUTAPPLIED; R.lines = P.logs.filter(l => /§PEEK|§SHEET_CLOSE/.test(l)); R.talk = P.logs.filter(l => /§PROBE_MARK|§FIND_TALK|§NL_VOICE (say|walk|snap|miss|moment|confirm)|§WALK_THERE|§RAIL_FOLD/.test(l)); await ctx.close(); return R;
}
const J = {
  V1: R => { const l = R.v1.list; return [!!l && l.min && l.line === l.row && l.rows === 0 && l.h <= 80 && R.v1c.mid >= 0.99, 'list=' + JSON.stringify(l) + ' screen=' + JSON.stringify(R.v1c)]; },
  V6: R => { const l = R.v6.list; return [!!l && l.idx !== R.v1.list.idx && l.line === l.row, 'idx ' + R.v1.list.idx + ' -> ' + (l && l.idx) + ' line="' + (l && l.line) + '" row="' + (l && l.row) + '"']; },
  V3: R => { const u = R.v3up && R.v3up.list, d = R.v3down && R.v3down.list; return [!!u && !u.min && u.rows > 5 && u.h > 300 && !!d && d.min && d.rows === 0, 'up=' + JSON.stringify(u) + ' down=' + JSON.stringify(d)]; },
  V5: R => { const a = R.v5, b = R.v5b || {}; return [!!(a && a.list && a.list.min) && !!(b.list && b.list.min) && !!b.box && b.wt && b.walk, 'after tap: list=' + !!(a && a.list) + ' | walking: list=' + !!b.list + ' box=' + !!b.box + ' route=' + b.wt]; },
  V2: R => { const s = R.v2 || {}; return [!!s.list && s.list.min && !!s.box && s.walk && R.v2c.free >= 0.75 && R.v2c.mid >= 0.95, 'row=' + R.routeRow + ' cardClosed=' + !!R.cardClosed + ' screen=' + JSON.stringify(R.v2c) + ' listH=' + (s.list && s.list.h) + ' boxH=' + (s.box && s.box.h)]; },
  V4: R => { const s = R.v2 && R.v2.box, d = R.v4down && R.v4down.box, u = R.v4up && R.v4up.box; return [!!s && s.line === R.v2.storey && s.steps === 0 && !!d && d.steps === d.all && d.all > 0 && !!u && u.steps === 0, 'rest="' + (s && s.line) + '" storey="' + (R.v2 && R.v2.storey) + '" down=' + (d && d.steps + '/' + d.all) + ' up=' + (u && u.steps)]; },
  V10: R => { const v = R.v10 || {}; return [!v.walk && v.pending && v.n > 0 && v.inb === v.n && (v.said || []).some(x => /Are you ready/.test(x)), 'walk=' + v.walk + ' route points on screen ' + v.inb + '/' + v.n + ' said=' + JSON.stringify(v.said)]; },
  V11: R => { const a = R.v10 || {}, b = R.v11 || {}; return [!b.walk && b.pending && b.dist / a.dist < 0.9, 'overview zoom x' + (b.dist / a.dist).toFixed(3) + ' walk=' + b.walk]; },
  V12: R => { const v = R.v12 || {}; return [v.walk && v.wt && v.m != null && v.m < 1, 'walking=' + v.walk + ' route=' + v.wt + ' from entrance m=' + (v.m != null ? v.m.toFixed(2) : 'n/a')]; },
  V8: R => [!!R.v8 && !R.v8.list, 'swipe down on the one-line list closes it: list=' + !!(R.v8 && R.v8.list)] };
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; }
      if (MUT && p === MUTS[MUT].file) { const src = String(b), t = MUTS[MUT].subs.reduce((a, [x, y]) => a.replace(x, () => y), src); MUTAPPLIED = t !== src; b = Buffer.from(t); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let checks = 0, fail = 0, red = 0, vac = false; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    const R = await scenario(br, o, null);
    if (R.routeRow == null || R.routeRow < 0) vac = true;
    for (const k of Object.keys(J)) { let v; try { v = J[k](R); } catch (e) { v = [false, 'not judged: ' + e.message]; } ck(k, v[0], v[1]); }
    const D = await open(br, o, DESK); await D.say('clash'); await D.waitSaid(/Clash 1 of/, 1500); await sleep(1000); const ds = await state(D.pg);
    ck('V7', !!ds.list && !ds.list.min && ds.list.rows > 5 && !D.logs.some(l => /§PEEK/.test(l)), 'desktop list=' + JSON.stringify(ds.list)); await D.ctx.close();
    ck('V9', R.errs.length === 0 && D.errs.length === 0, 'page errors ' + JSON.stringify(R.errs.concat(D.errs).slice(0, 3)));
    (R.lines || []).slice(0, 30).forEach(l => S(l));
    (R.talk || []).slice(-90).forEach(l => S('  TALK ' + l.slice(0, 240)));   // the page's own Talk / voice lines, read when V5 / V10 fail (marks: §PROBE_MARK)
    for (const [mut, k] of [['noPeek', 'V1'], ['tapCloses', 'V5'], ['staleLine', 'V6'], ['walkAtOnce', 'V10']]) { const M = await scenario(br, o, mut); let v; try { v = J[k](M); } catch (e) { v = [false, 'threw ' + e.message]; }
      const caught = M.applied && !v[0]; if (caught) red++; S('RED ' + mut + ' applied=' + M.applied + ' ' + k + ' ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1]); }
  } catch (e) { S('§PROBE_ERR ' + e.stack); fail++; }
  S('§P-AR-PANELS checks=' + checks + ' fail=' + fail + ' red=' + red + '/4 verdict=' + (vac || !checks ? 'INCONCLUSIVE' : fail || red < 4 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close();
})();
