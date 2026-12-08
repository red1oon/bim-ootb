// ⚠ DO NOT REMOVE — PROBE P-TALK-CAM (the REAL page, phone context) for prompts/NLP_GUIDED_CATEGORIES.md "Talk camera words". READ ITS OUTPUT (and probe_talk_camera.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: on a phone the voice cannot move the view ("zoom in" was a miss). The camera words must work whenever the Menu is not on, step the real camera by the stated
//   amounts, stay silent, and not be heard while the Menu is on. SIMULATED: the voice's final() and the recogniser's word list (window.__findTalkTest stub). Not measured: recognition of real speech.
// RUN: node viewer/tests/probe_talk_camera.js   (headless Chromium, software GL, service worker blocked). MUT (served source): camOffers -> C5 · camInMenu -> C6 · offIgnored -> C7
// VERDICT: §P-TALK-CAM checks=<n> fail=<n> red=<k>/3 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_talk_camera.log'), out = [];
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const MUTS = {
  camOffers: { file: '/viewer/find_talk.js', subs: [["camQuiet = o.mut !== 'camOffers';", "camQuiet = false;"]] },
  camInMenu: { file: '/viewer/find_talk.js', subs: [["(!menuOn || o.mut === 'camInMenu') &&", ""]] },
  offIgnored: { file: '/nl/voice.js', subs: [["&& o.mut !== 'offIgnored'", "&& false"]] } };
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
const cam = pg => pg.evaluate(() => { const A = APP, c = A.camera, t = A.controls.target; c.updateMatrixWorld(); const col = i => new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, i).toArray();
  return { p: c.position.toArray(), t: t.toArray(), right: col(0), up: col(1), wup: c.up.toArray(), fov: c.fov }; });
const phr = pg => pg.evaluate(() => window.__phr || (window.__stub.cb && window.__stub.cb.phrases) || []);
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), len = a => Math.sqrt(dot(a, a));
const unit = a => a.map(v => v / len(a)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// signed turn of the view offset round the up axis, in degrees
const turn = (a, b) => { const u = unit(a.wup), flat = v => sub(v, u.map(x => x * dot(v, u))), x = flat(sub(a.p, a.t)), y = flat(sub(b.p, b.t)); return Math.atan2(dot(cross(x, y), u), dot(x, y)) * 180 / Math.PI; };
const findShown = pg => pg.evaluate(() => { const p = document.getElementById('find-panel'); return !!p && p.getBoundingClientRect().height > 0 && getComputedStyle(p).display !== 'none'; });
const WORDS = ['zoom', 'rotate', 'move', 'zoom in', 'zoom out', 'rotate left', 'rotate right', 'move up', 'move down', 'move left', 'move right'];
const has = (l, ws) => ws.filter(w => l.indexOf(w) >= 0);
async function scenario(br, o, mut) {
  MUT = mut; MUTAPPLIED = false; const R = { mut }, P = await open(br, o, PHONE), { pg, say } = P;
  const step = async w => { const a = await cam(pg); await say(w); await sleep(900); const b = await cam(pg), said = await pg.evaluate(() => window.__said.slice()); return { w, a, b, said }; };
  await sleep(1000); R.start = await phr(pg);
  R.zin = await step('zoom in'); R.zout = await step('zoom out');
  await say('zoom'); await sleep(600); R.askZ = await pg.evaluate(() => window.__said.slice()); R.zc = await step('closer'); R.zf = await step('further'); R.askR = await step('rotate'); R.askRph = await phr(pg); R.l1 = await step('left'); R.l2 = await step('left'); R.r1 = await step('right');
  R.askM = await step('move'); R.up = await step('up'); R.down = await step('down'); R.left = await step('left'); R.right = await step('right'); R.higher = await step('higher'); R.lower = await step('lower');
  await pg.evaluate(() => { window.__said.length = 0; }); await sleep(14000); R.quiet = await pg.evaluate(() => window.__said.slice());
  await say('stop'); await sleep(600); R.afterStop = await phr(pg);
  await say('menu'); await P.waitSaid(/Do you want to find/, 200); await sleep(600); R.menu = { ph: await phr(pg), find: await findShown(pg), said: await pg.evaluate(() => window.__said.slice()) };
  R.closes = [];
  for (const word of ['off', 'close', 'stop']) {
    if (word !== 'off') { await say('menu'); await P.waitSaid(/Do you want to find/, 200); await sleep(600); }
    const open1 = await findShown(pg); await say(word); await sleep(900); const ph = await phr(pg), shown = await findShown(pg), z = await step('zoom in');
    R.closes.push({ word, open1, shown, ph, z, said: z.said });
  }
  await pg.evaluate(() => { APP.walkModeActive = true; }); await say('stop'); await sleep(600); R.walk = await phr(pg); await pg.evaluate(() => { APP.walkModeActive = false; });
  R.errs = P.errs; R.applied = MUTAPPLIED; R.lines = P.logs.filter(l => /§CAM_STEP|§FIND_TALK camera|§FIND_TALK menu closed|§NL_VOICE menu |§NL_VOICE silence resting/.test(l)); await P.ctx.close(); return R;
}
const near = (x, y, e) => Math.abs(x - y) <= (e || 0.02);
const zr = s => len(sub(s.b.p, s.b.t)) / len(sub(s.a.p, s.a.t));
const mv = (s, axis, sign) => { const dp = sub(s.b.p, s.a.p), dt = sub(s.b.t, s.a.t), want = 0.4 * len(sub(s.a.p, s.a.t)) * Math.tan(s.a.fov * Math.PI / 360); return { got: +len(dt).toFixed(3), want: +want.toFixed(3), along: +(dot(dt, s.a[axis]) / (len(dt) || 1) * sign).toFixed(3), same: +len(sub(dp, dt)).toFixed(4) }; };
const J = {
  C1: R => [has(R.start, WORDS).length === WORDS.length && has(R.start, ['in', 'out', 'off', 'close']).length === 0, 'at start: ' + has(R.start, WORDS).length + '/' + WORDS.length + ' words of ' + R.start.length + ' heard; bare in/out/off/close=' + JSON.stringify(has(R.start, ['in', 'out', 'off', 'close']))],
  C2: R => [near(zr(R.zin), 0.8) && near(zr(R.zout), 1.25) && R.askZ.indexOf('Closer or further?') >= 0 && near(zr(R.zc), 0.8) && near(zr(R.zf), 1.25), 'in x' + zr(R.zin).toFixed(3) + ' out x' + zr(R.zout).toFixed(3) + ' asked=' + JSON.stringify(R.askZ) + ' closer x' + zr(R.zc).toFixed(3) + ' further x' + zr(R.zf).toFixed(3)],
  C3: R => { const a = turn(R.l1.a, R.l1.b), b = turn(R.l2.a, R.l2.b), c = turn(R.r1.a, R.r1.b); return [R.askR.said.indexOf('Left or right?') >= 0 && has(R.askRph, ['left', 'right']).length === 2 && near(a, -30, 0.5) && near(b, -30, 0.5) && near(c, 30, 0.5), 'asked=' + JSON.stringify(R.askR.said) + ' left=' + a.toFixed(1) + ' left=' + b.toFixed(1) + ' right=' + c.toFixed(1)]; },
  C4: R => { const r = { up: mv(R.up, 'up', 1), down: mv(R.down, 'up', -1), left: mv(R.left, 'right', -1), right: mv(R.right, 'right', 1), higher: mv(R.higher, 'up', 1), lower: mv(R.lower, 'up', -1) }; return [R.askM.said.indexOf('Higher, lower, left or right?') >= 0 && Object.values(r).every(v => near(v.got, v.want, v.want * 0.02) && v.along > 0.99 && v.same < 0.01), 'asked=' + JSON.stringify(R.askM.said) + ' ' + JSON.stringify(r)]; },
  C5: R => { const said = [R.zin, R.zout, R.l1, R.l2, R.r1, R.up, R.down, R.left, R.right].map(s => s.said).flat(); return [said.length === 0 && R.quiet.length === 0 && has(R.afterStop, ['left', 'right', 'up', 'down']).length === 0, 'spoken after 9 steps=' + JSON.stringify(said.slice(0, 3)) + ' in 14 s of quiet=' + JSON.stringify(R.quiet.slice(0, 3)) + ' bare words after stop=' + has(R.afterStop, ['left', 'up']).length]; },
  C6: R => [has(R.menu.ph, WORDS).length === 0 && has(R.menu.ph, ['off', 'close']).length === 2 && R.menu.find, 'menu on: camera words heard=' + JSON.stringify(has(R.menu.ph, WORDS)) + ' off/close=' + has(R.menu.ph, ['off', 'close']).length + ' find shown=' + R.menu.find],
  C7: R => [R.closes.every(c => c.open1 && !c.shown && has(c.ph, WORDS).length === WORDS.length && has(c.ph, ['off', 'close']).length === 0 && near(zr(c.z), 0.8) && c.said.length === 0), R.closes.map(c => c.word + ': find ' + c.open1 + '->' + c.shown + ' words=' + has(c.ph, WORDS).length + ' zoom x' + zr(c.z).toFixed(2) + ' said=' + JSON.stringify(c.said.slice(0, 2))).join(' | ')],
  C8: R => [has(R.walk, WORDS).length === 0, 'walk mode: camera words heard=' + JSON.stringify(has(R.walk, WORDS))] };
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
    const R = await scenario(br, o, null); vac = !R.start.length;
    for (const k of Object.keys(J)) { let v; try { v = J[k](R); } catch (e) { v = [false, 'not judged: ' + e.message]; } ck(k, v[0], v[1]); }
    const D = await open(br, o, DESK); await sleep(1000); const dp = await phr(D.pg);
    ck('C9', dp.length > 0 && has(dp, WORDS).length === 0, 'desktop: ' + dp.length + ' words heard, camera words=' + JSON.stringify(has(dp, WORDS))); await D.ctx.close();
    ck('C10', R.errs.length === 0 && D.errs.length === 0, 'page errors ' + JSON.stringify(R.errs.concat(D.errs).slice(0, 3)));
    R.lines.slice(0, 30).forEach(l => S(l));
    for (const [mut, k] of [['camOffers', 'C5'], ['camInMenu', 'C6'], ['offIgnored', 'C7']]) { const M = await scenario(br, o, mut); let v; try { v = J[k](M); } catch (e) { v = [false, 'threw ' + e.message]; }
      const caught = M.applied && !v[0]; if (caught) red++; S('RED ' + mut + ' applied=' + M.applied + ' ' + k + ' ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1].slice(0, 300)); }
  } catch (e) { S('§PROBE_ERR ' + e.stack); fail++; }
  S('§P-TALK-CAM checks=' + checks + ' fail=' + fail + ' red=' + red + '/3 verdict=' + (vac || !checks ? 'INCONCLUSIVE' : fail || red < 3 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close();
})();
