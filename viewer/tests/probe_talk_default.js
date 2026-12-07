// ⚠ DO NOT REMOVE — PROBE P-TALK-DEFAULT (the REAL page) for prompts/NLP_GUIDED_CATEGORIES.md "Talk default ON on a phone + Please wait". READ ITS OUTPUT (and viewer/tests/probe_talk_default.log); the exit code is not evidence.
// OWNER 2026-12-07: "When something is loading or slow 'Please wait' this is when mobile is default to talk ON." · "For now default ON until user touches it's icon to toggle Off".
// The real viewer/viewer.html on the HHS Office building, headless, SOFTWARE GL ONLY (never headed, never GPU), service worker blocked. A headless browser has no speech recogniser / local voice: the voice is the documented test seam
//   window.__findTalkTest (stub engine + recording speaker); the stub can play the browser's "AudioContext suspended until a gesture" limit (audioState / resume) so the one-gesture path is asserted exactly.
//   D1  PHONE (390x844, touch), fresh profile: Talk is LISTENING after load with ZERO user gestures (a capture listener counts pointerdown/keydown/click: 0), the mic is visible (pill or dot), `§TALK_DEFAULT auto=true why=phone-default`
//   D1g the gesture limit, asserted exactly with the stub playing "suspended": pill says "Tap to start", stays suspended with no touch (non-vacuous), ONE tap anywhere resumes it (`gesture=resume`), pill "Listening"
//   D2  a tap on the live-mic icon -> OFF and remembered; reload -> still OFF: no auto start, Find's lazy bundle NOT loaded at boot (`boot skip=remembered-off`)
//   D3  the Talk pill tapped ON (Find opened) -> listening, remembered ON; reload -> listening again with no tap; the pill tapped OFF -> remembered OFF; reload -> still off
//   D4  DESKTOP fresh: not listening, the bundle not loaded at boot, `auto=false why=desktop` once Find is opened
//   D5  a planted slow run (shipped WAIT_MS + 1500 ms) -> "Please wait." spoken ONCE, before the answer, then the answer (== independent SQL); D6 a fast run -> never
//   M   the measurement lines (§MEASURE) the threshold WAIT_MS was chosen from; L the browser limits measured in this headless Chromium
// RED CONTROLS (a served-file mutant must make ITS check FAIL, else INCONCLUSIVE): noPhoneDefault -> D1 · offNotRemembered -> D2 · waitRepeats -> D5 · waitOnFast -> D6
// RUN: node viewer/tests/probe_talk_default.js [only=D1,D5] [nomut]   (a loaded machine: a timeout is INCONCLUSIVE — re-run longer)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_talk_default.log'), out = [];
const ONLY = (process.argv.find(a => /^only=/.test(a)) || '').slice(5).split(',').filter(Boolean), NOMUT = process.argv.includes('nomut'), want = id => !ONLY.length || ONLY.includes(id);
let MUT = null, MUTSEEN = false;
const MUTS = {   // served-file mutants
  noPhoneDefault: { re: /\/viewer\/find_talk\.js$/, ed: [["if (!phone) return { auto: false, why: 'desktop'", "if (true) return { auto: false, why: 'desktop'"]] },
  offNotRemembered: { re: /\/viewer\/find_talk\.js$/, ed: [["store.setItem(ON_KEY, on ? 'on' : 'off');", "store.setItem(ON_KEY, 'on');"]] },
  waitRepeats: { re: /\/nl\/voice\.js$/, ed: [["tm = setTimeout(function () { if (done ||", "tm = setInterval(function () { if (done ||"]] },
  waitOnFast: { re: /\/nl\/voice\.js$/, ed: [["if (timing.wait > 0) { tm = setTimeout(", "lineSay('wait', o.waitLine).catch(function () {}); if (timing.wait > 0) { tm = setTimeout("]] } };   // says it at once, whatever the run takes
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, checks = 0, vac = 0; const ck = (id, ok, m, vacuous) => { if (vacuous) { vac++; S('INCONCLUSIVE ' + id + ' ' + m); return false; } checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); return ok; };
const INIT = o0 => {   // the test seam: a stub recogniser engine + a recording speaker; counts every real user gesture. o0.noSeam = the REAL engine (no stub). Logs the browser's own state 2 s after load WITHOUT any Playwright evaluate (an evaluate is itself a user activation).
  const susp = o0 && o0.susp;
  setTimeout(() => { try { const a = new AudioContext(); setTimeout(() => console.log('§PROBE_L ua=' + navigator.userActivation.hasBeenActive + ' newAudioContext=' + a.state + ' voices=' + (window.speechSynthesis ? speechSynthesis.getVoices().length : 'n/a') + ' gest=' + window.__gest), 300); } catch (e) { console.log('§PROBE_L threw ' + e.message); } }, 2000);
  window.__said = []; window.__stub = { listening: false, cb: null }; window.__gest = 0; window.__resumed = 0; window.__susp = !!susp;
  ['pointerdown', 'keydown', 'click', 'touchstart'].forEach(t => window.addEventListener(t, () => { window.__gest++; }, true));
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  if (o0 && o0.noSeam) return;
  window.__findTalkTest = { walkWait: 600000, say,
    engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; window.__phr = o.phrases; window.__stub.listening = true; }, stop() { window.__stub.listening = false; }, setPhrases: async p => { window.__phr = p; }, level: () => 0.5,
      audioState: () => (window.__susp && !window.__resumed ? 'suspended' : 'running'), resume: async () => { window.__resumed++; } } };
};
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } if (MUT && MUTS[MUT].re.test(p)) { const src = String(b); b = Buffer.from(MUTS[MUT].ed.reduce((a, [x, y]) => a.replace(x, y), src)); if (b.toString() !== src) MUTSEEN = true; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const origin = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' }, DESK = { viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' };
  const mk = async (opts, o0, brx) => { const c = await (brx || br).newContext(opts); await c.addInitScript(INIT, o0 || {}); const pg = await c.newPage(), L = []; pg.on('console', m => { const t = m.text(); if (/§PROBE_L|§TALK_DEFAULT|§TALK_WAIT|§CAPS|§FIND_TALK (ready|voice ready|pill|dot)|§NL_VOICE (off|listening|line|model|tts|engine)/.test(t)) L.push(t); }); pg.on('pageerror', e => L.push('PAGEERROR ' + e.message)); pg.on('dialog', d => d.dismiss()); return { c, pg, L }; };
  const loaded = async pg => { for (let i = 0; i < 4000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) return true; await sleep(100); } return false; };
  const until = async (pg, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sleep(150); } return false; };
  const gotoLog = async (h, re, ms) => { h.L.length = 0; await h.pg.goto(origin + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 180000 }); const t0 = Date.now(); while (Date.now() - t0 < (ms || SETTLE)) { if (h.L.some(l => re.test(l))) return true; await sleep(250); } return false; };   // waits on the PAGE'S OWN log lines: no evaluate before Talk had its chance (an evaluate counts as a user activation)
  const goto = async (h, ms) => { h.L.length = 0; await h.pg.goto(origin + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 180000 }); return loaded(h.pg); };
  const mic = pg => pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden'; return { listening: !!window.__stub.listening, pill: v(document.getElementById('find-talk-pill')), dot: v(document.getElementById('find-talk-dot')), txt: (document.getElementById('find-talk-txt') || {}).textContent || null,
    gest: window.__gest, stored: localStorage.getItem('bim_find_talk_on_v1'), block: localStorage.getItem('bim_find_talk_autoblock_v1'), navLoaded: !!(window.APP && APP._navigateLoaded) }; });
  const has = (L, re) => L.filter(l => re.test(l)); var SETTLE = 150000;
  S('§P-TALK-DEFAULT start MUT=' + (MUT || 'none') + ' only=' + (ONLY.join(',') || 'all'));
  // ───────── the scenarios (each returns its evidence; a mutant run judges the SAME evidence) ─────────
  async function runPhone() {   // D1 · D2 · D3 on ONE phone profile (localStorage carries across reloads)
    const R = {}, h = await mk(PHONE); R.l1 = await gotoLog(h, /§TALK_DEFAULT result=/); await sleep(2500); R.d1L = h.L.slice(); R.loaded = await loaded(h.pg);
    R.caps = has(h.L, /§CAPS/)[0] || ''; await until(h.pg, () => window.__stub.listening === true, 10000); R.d1 = await mic(h.pg); R.limits = has(h.L, /§PROBE_L/)[0] || '';
    if (!want('D2') && !want('D3')) { await h.c.close(); return R; }
    // D2: tap the live-mic dot (the icon on screen) -> off + remembered
    const box = await h.pg.locator('#find-talk-dot').boundingBox().catch(() => null); if (box) await h.pg.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); await sleep(600); R.d2a = await mic(h.pg);
    await gotoLog(h, /§TALK_DEFAULT boot skip=/, 120000); await loaded(h.pg); await sleep(12000); R.d2b = await mic(h.pg); R.d2bL = h.L.slice();   // reload: nothing may start Talk by itself
    // D3: open Find, tap the Talk pill ON -> listening + remembered; reload -> listening again without a tap
    await h.pg.evaluate(() => APP.openFindPanel('')); await until(h.pg, () => !!document.getElementById('find-mode-ask'), 90000); await h.pg.evaluate(() => document.getElementById('find-mode-ask').click());
    await until(h.pg, () => !!window.__findTalk && !!document.getElementById('find-talk-pill'), 60000); R.d3pre = await mic(h.pg); await sleep(800);
    await h.pg.click('#find-talk-pill'); await until(h.pg, () => window.__stub.listening === true, 30000); await sleep(400); R.d3a = await mic(h.pg);
    R.d3b0 = await gotoLog(h, /§TALK_DEFAULT result=/); await sleep(2500); R.d3bL = h.L.slice(); await loaded(h.pg); R.d3b = await mic(h.pg);
    await h.pg.evaluate(() => APP.openFindPanel('')); await until(h.pg, () => !!document.getElementById('find-mode-ask'), 90000); await h.pg.evaluate(() => document.getElementById('find-mode-ask').click());
    await until(h.pg, () => !!document.getElementById('find-talk-pill'), 60000); await sleep(600);
    await h.pg.click('#find-talk-pill'); await until(h.pg, () => window.__stub.listening === false, 30000); await sleep(400); R.d3c = await mic(h.pg);
    await gotoLog(h, /§TALK_DEFAULT boot skip=/, 120000); await loaded(h.pg); await sleep(12000); R.d3d = await mic(h.pg); await h.c.close(); return R; }
  const judge = {
    D1: R => { const b = [], d = R.d1 || {}; if (!R.loaded) b.push('page never loaded'); if (!/phone=true/.test(R.caps)) b.push('not a phone: ' + R.caps); if (!R.l1) b.push('Talk never started by itself'); if (d.gest !== 0) b.push('gestures ' + d.gest + ' (want 0)');
      if (!(d.pill || d.dot)) b.push('a live mic with neither pill nor dot visible'); if (d.txt !== 'Listening') b.push('pill text ' + d.txt); if (!has(R.d1L || [], /§TALK_DEFAULT auto=true why=phone-default phone=true stored=none/).length) b.push('no auto=true line'); if (!has(R.d1L || [], /§TALK_DEFAULT result=listening/).length) b.push('no result=listening line'); return b; },
    D2: R => { const b = [], a = R.d2a || {}, c = R.d2b || {}; if (!R.d1 || !R.d1.listening) b.push('vacuous: Talk was not on before the tap'); if (a.listening) b.push('still listening after the tap'); if (a.stored !== 'off') b.push('stored ' + a.stored + ' after the tap (want off)'); if (!R.d2bL || !R.d2bL.some(l => /§CAPS phone=true/.test(l))) b.push('reload did not reach a phone page');
      if (c.listening) b.push('reload: Talk started by itself although OFF was remembered'); if (c.navLoaded) b.push('reload: Find bundle loaded at boot although OFF was remembered'); if (!has(R.d2bL || [], /§TALK_DEFAULT boot skip=remembered-off/).length) b.push('no boot skip line'); if (has(R.d2bL || [], /§TALK_DEFAULT auto=true/).length) b.push('an auto=true line'); return b; },
    D3: R => { const b = [], p = R.d3pre || {}, a = R.d3a || {}, c = R.d3b || {}; if (p.listening) b.push('vacuous: already listening before the ON tap'); if (!a.listening || a.stored !== 'on') b.push('ON tap: listening ' + a.listening + ' stored ' + a.stored); if (!R.d3b0 || c.gest !== 0) b.push('reload after ON: listening ' + R.d3b0 + ' gestures ' + c.gest);
      if (!has(R.d3bL || [], /§TALK_DEFAULT result=listening/).length) b.push('no result=listening after the reload'); const d = R.d3c || {}, e = R.d3d || {}; if (d.listening || d.stored !== 'off') b.push('OFF tap on the pill: listening ' + d.listening + ' stored ' + d.stored); if (e.listening || e.navLoaded) b.push('reload after the pill OFF: listening ' + e.listening + ' bundle ' + e.navLoaded); return b; } };
  async function runDesk() {   // D4 · D5 · D6
    const R = {}, h = await mk(DESK); R.loaded = await goto(h); await sleep(12000); R.d4a = await mic(h.pg); R.d4aL = h.L.slice();
    await h.pg.evaluate(() => APP.openFindPanel('')); await until(h.pg, () => !!document.getElementById('find-mode-ask'), 90000); await h.pg.evaluate(() => document.getElementById('find-mode-ask').click());
    await until(h.pg, () => !!window.__findTalk && !!document.getElementById('find-talk-pill'), 60000); await until(h.pg, () => !!window.__findTalk, 30000); await sleep(4000); R.d4b = await mic(h.pg); R.d4bL = h.L.slice();
    await h.pg.click('#find-talk-pill'); await until(h.pg, () => window.__stub.listening === true, 30000); await sleep(500);
    R.WAIT = await h.pg.evaluate(() => window.NLVoice.WAIT_MS); R.nDoors = await h.pg.evaluate(() => APP.db.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class LIKE '%Door%'")[0].values[0][0]); R.nSlabs = await h.pg.evaluate(() => APP.db.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class LIKE '%Slab%'")[0].values[0][0]);
    await h.pg.evaluate(() => { window.__said.length = 0; return window.__stub.cb.final('how many doors'); }); await sleep(1500); R.fast = { said: await h.pg.evaluate(() => window.__said.slice()), w: has(h.L, /§TALK_WAIT .*what="how many doors"/) };
    await h.pg.evaluate(() => window.__stub.cb.final('stop')); await sleep(200);
    await h.pg.evaluate(ms => { const F = window.__findTalk.facade, o = F.ask; window.__said.length = 0; F.ask = async function (t) { await new Promise(r => setTimeout(r, ms)); return o.call(F, t); }; }, R.WAIT * 2 + 1500);   // two thresholds + 1.5 s: a repeating timer would say it at least twice
    await h.pg.evaluate(() => window.__stub.cb.final('how many slabs')); await until(h.pg, () => window.__said.some(t => /^There are [\d,]+ slabs\./.test(t)), 60000); await sleep(600); R.slow = { said: await h.pg.evaluate(() => window.__said.slice()), w: has(h.L, /§TALK_WAIT .*what="how many slabs"/) };
    await h.c.close(); return R; }
  const judgeD = {
    D4: R => { const b = [], a = R.d4a || {}, c = R.d4b || {}; if (!R.loaded) b.push('page never loaded'); if (a.listening || a.navLoaded) b.push('boot: listening ' + a.listening + ' bundle loaded ' + a.navLoaded); if (has(R.d4aL || [], /§TALK_DEFAULT auto=true/).length) b.push('an auto=true line on desktop');
      if (c.listening) b.push('after Find opened: listening'); if (!has(R.d4bL || [], /§TALK_DEFAULT auto=false why=desktop phone=false/).length) b.push('no auto=false why=desktop line (Talk never mounted?)'); return b; },
    D5: R => { const b = [], s = (R.slow || {}).said || [], i = s.indexOf('Please wait.'), j = s.findIndex(t => /^There are [\d,]+ slabs\./.test(t)), w = (R.slow || {}).w || [];
      if (!s.length) b.push('vacuous: nothing spoken'); if (s.filter(t => t === 'Please wait.').length !== 1) b.push('"Please wait." spoken ' + s.filter(t => t === 'Please wait.').length + ' times (want 1)'); if (!(i >= 0 && j > i)) b.push('order: wait at ' + i + ', answer at ' + j);
      if (j >= 0 && s[j] !== 'There are ' + Number(R.nSlabs).toLocaleString('en-US') + ' slabs.') b.push('answer ' + s[j] + ' != SQL ' + R.nSlabs); if (w.length !== 1 || !/said=true/.test(w[0])) b.push('§TALK_WAIT ' + JSON.stringify(w)); return b; },
    D6: R => { const b = [], s = (R.fast || {}).said || [], w = (R.fast || {}).w || []; if (!s.some(t => /^There are [\d,]+ doors\./.test(t))) b.push('vacuous: the fast question got no answer'); if (s.includes('Please wait.')) b.push('"Please wait." said on a fast run'); if (w.length !== 1 || !/said=false/.test(w[0])) b.push('§TALK_WAIT ' + JSON.stringify(w));
      if (s.some(t => /^There are [\d,]+ doors\./.test(t)) && s.find(t => /^There are [\d,]+ doors\./.test(t)) !== 'There are ' + Number(R.nDoors).toLocaleString('en-US') + ' doors.') b.push('answer != SQL ' + R.nDoors); return b; } };
  async function runGesture() {   // D1g: the stub plays "AudioContext suspended until a gesture"
    const R = {}, h = await mk(PHONE, { susp: true }); R.l1 = await gotoLog(h, /§TALK_DEFAULT result=/); await sleep(1500); R.loaded = await loaded(h.pg); R.a = await mic(h.pg); R.res0 = await h.pg.evaluate(() => window.__resumed); R.aL = h.L.slice();
    await h.pg.touchscreen.tap(60, 400); await sleep(1500); R.b = await mic(h.pg); R.res1 = await h.pg.evaluate(() => window.__resumed); R.bL = h.L.slice(); await h.c.close(); return R; }
  const judgeG = R => { const b = []; if (!R.loaded || !R.l1) b.push('vacuous: Talk did not start'); if (R.a.txt !== 'Tap to start') b.push('suspended: pill text ' + R.a.txt + ' (want Tap to start)'); if (R.res0 !== 0) b.push('resumed before any gesture'); if (R.a.gest !== 0) b.push('gestures before the tap ' + R.a.gest);
    if (!has(R.aL, /§TALK_DEFAULT gesture=needed/).length) b.push('no gesture=needed line'); if (R.res1 !== 1) b.push('one tap resumed ' + R.res1 + ' times (want 1)'); if (R.b.txt !== 'Listening') b.push('after the tap pill text ' + R.b.txt); if (!has(R.bL, /§TALK_DEFAULT gesture=resume audio=running/).length) b.push('no gesture=resume audio=running line'); return b; };
  async function runReal() {   // R · D7: the REAL engine (vosk + the OCI model) on a phone profile, a FAKE microphone device (Chromium's own), the real autoplay policy, the confirm dialog answered by this script (= the person)
    const R = {}, brR = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
    const mkR = async answer => { const h = await mk(Object.assign({ permissions: ['microphone'] }, PHONE), { noSeam: true }, brR); h.dialogs = []; h.pg.removeAllListeners('dialog'); h.pg.on('dialog', d => { h.dialogs.push(d.message()); (answer ? d.accept() : d.dismiss()); }); return h; };
    { const h = await mkR(true); R.cold = await gotoLog(h, /§TALK_DEFAULT result=/, 600000); await sleep(1500); R.coldL = h.L.slice(); R.dialogs = h.dialogs.slice(); R.audio0 = ((has(h.L, /§TALK_DEFAULT result=/)[0] || '').match(/audio=(\w+)/) || [])[1] || null;
      await h.pg.touchscreen.tap(30, 300); await sleep(2500); R.afterTapL = h.L.slice(); R.afterTap = await h.pg.evaluate(() => ({ txt: (document.getElementById('find-talk-txt') || {}).textContent || null, stored: localStorage.getItem('bim_find_talk_on_v1') }));
      R.warm = await gotoLog(h, /§TALK_DEFAULT result=/, 300000); await sleep(1500); R.warmL = h.L.slice(); R.warmDialogs = h.dialogs.length; await h.c.close(); }
    { const h = await mkR(false); R.decl = await gotoLog(h, /§TALK_DEFAULT result=/, 300000); await sleep(1500); R.declL = h.L.slice(); R.declDialogs = h.dialogs.length; R.declStore = await h.pg.evaluate(() => ({ block: localStorage.getItem('bim_find_talk_autoblock_v1'), on: localStorage.getItem('bim_find_talk_on_v1'), txt: (document.getElementById('find-talk-txt') || {}).textContent || null }));
      R.decl2 = await gotoLog(h, /§TALK_DEFAULT boot skip=/, 120000); await loaded(h.pg); await sleep(8000); R.decl2L = h.L.slice(); R.decl2Dialogs = h.dialogs.length; R.decl2Nav = await h.pg.evaluate(() => !!APP._navigateLoaded); await h.c.close(); }
    await brR.close(); return R; }
  async function runMeasure() {   // M: every voice-run turn through the REAL page, its §TALK_WAIT ms (the threshold WAIT_MS is chosen from these; a run is judged by the logs, never by a picture)
    const R = { rows: [] }, h = await mk(DESK), t0 = Date.now(); await h.pg.goto(origin + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 180000 }); R.loaded = await loaded(h.pg); R.loadMs = Date.now() - t0;
    await h.pg.evaluate(() => APP.openFindPanel('')); await until(h.pg, () => !!document.getElementById('find-mode-ask'), 90000); await h.pg.evaluate(() => document.getElementById('find-mode-ask').click()); await until(h.pg, () => !!window.__findTalk && !!document.getElementById('find-talk-pill'), 60000); await sleep(3000);
    await h.pg.click('#find-talk-pill'); await until(h.pg, () => window.__stub.listening === true, 30000); await sleep(500);
    const lvl = await h.pg.evaluate(() => (window.__findTalk.facade.flat().filter(t => /^level 1$/i.test(t))[0] || null));
    const say = async (term, kind) => { const n0 = h.L.filter(l => /§TALK_WAIT/.test(l)).length; await h.pg.evaluate(t => { window.__said.length = 0; return window.__stub.cb.final(t); }, term); const t1 = Date.now(); let line = null;
      while (Date.now() - t1 < 240000) { const w = h.L.filter(l => /§TALK_WAIT/.test(l)); if (w.length > n0) { line = w[w.length - 1]; break; } await sleep(100); } await sleep(700); R.rows.push({ term, kind, line }); return line; };
    const stop = async () => { await h.pg.evaluate(() => window.__stub.cb.final('stop')); await sleep(300); };
    await say('how many doors', 'count'); await stop(); await say('show doors', 'list+select+frame'); await stop(); if (lvl) { await say(lvl, 'category select'); await stop(); }
    await say('Menu', 'menu'); await stop();
    await say('clash', 'clash matrix'); await h.pg.evaluate(() => {}); R.clashSaid = await until(h.pg, () => window.__said.some(t => /Clash 1 of/.test(t)), 240000); await until(h.pg, () => window.__said.some(t => /walk there\?/.test(t)), 60000);
    await say('yes', 'route build (walk there)'); await sleep(1500); await stop();
    await h.pg.evaluate(() => { window.__said.length = 0; return window.__stub.cb.final('send to ERP'); }); await until(h.pg, () => window.__said.some(t => /Say yes to run/.test(t)), 60000);   // the gate is a question, not a run: no wait
    await say('yes', 'push to ERP (db write)'); await sleep(1500);
    R.WAIT = await h.pg.evaluate(() => window.NLVoice.WAIT_MS);
    R.cat = lvl; await h.c.close(); return R; }
  const judgeR = R => { const b = []; if (!R.cold) b.push('vacuous: no result line on the cold start'); if (!R.dialogs.length || !/one-time download/.test(R.dialogs[0])) b.push('the consent dialog was not asked: ' + JSON.stringify(R.dialogs)); if (R.dialogs.length !== 1) b.push('dialogs on the cold start ' + R.dialogs.length);
    if (!has(R.coldL, /§TALK_DEFAULT result=listening/).length) b.push('cold start did not reach listening: ' + (has(R.coldL, /§TALK_DEFAULT result=/)[0] || 'none')); if (!has(R.coldL, /§TALK_WAIT .*what="voice model"/).length) b.push('no §TALK_WAIT for the model load');
    if (R.audio0 === 'suspended') { if (R.afterTap.txt !== 'Listening' || !has(R.afterTapL, /§TALK_DEFAULT gesture=resume audio=running/).length) b.push('suspended, but the first tap did not resume it: ' + R.afterTap.txt); } else if (R.audio0 !== 'running') b.push('audio state ' + R.audio0);
    if (!R.warm || R.warmDialogs !== 1) b.push('warm start: result ' + R.warm + ', dialogs ' + R.warmDialogs + ' (want no 2nd dialog)'); if (!has(R.warmL, /§TALK_DEFAULT result=listening/).length) b.push('warm start did not listen');
    if (!R.decl || !has(R.declL, /§TALK_DEFAULT result=off:download-declined/).length) b.push('a declined download is not reported: ' + (has(R.declL, /§TALK_DEFAULT result=/)[0] || 'none')); if (R.declStore.block !== 'download-declined') b.push('autoblock ' + R.declStore.block); if (R.declStore.on === 'off') b.push('a declined download wrote OFF (it is not an icon tap)');
    if (R.declDialogs !== 1) b.push('declined: dialogs ' + R.declDialogs); if (R.decl2Dialogs !== 1) b.push('after the decline the reload asked again (' + R.decl2Dialogs + ' dialogs)'); if (R.decl2Nav) b.push('after the decline the Find bundle still loaded at boot'); if (!has(R.decl2L, /§TALK_DEFAULT boot skip=autoblock:download-declined/).length) b.push('no boot skip=autoblock line'); return b; };
  // ───────── run ─────────
  const report = (id, bad, msg, vacuous) => ck(id, !bad.length, msg + (bad.length ? ' · ' + bad.join(' | ') : ''), vacuous);
  async function all() { const res = {}; if (want('D1') || want('D2') || want('D3')) res.P = await runPhone(); if (want('D4') || want('D5') || want('D6')) res.D = await runDesk(); if (want('D1g')) res.G = await runGesture(); if (want('R')) res.R = await runReal(); if (want('M')) res.M = await runMeasure(); return res; }
  const base = await all(); const P = base.P, D = base.D, G = base.G, RR = base.R, MM = base.M;
  if (P) { S('§MEASURE L (headless Chromium, phone emulation, NO gesture, read from the page itself 2 s after load, no Playwright evaluate before it): ' + (P.limits || 'NO LINE') + ' · ' + (P.caps || ''));
    if (want('D1')) report('D1', judge.D1(P), 'phone, fresh profile: Talk listening after load with 0 gestures, mic visible (pill ' + (P.d1 || {}).pill + ' dot ' + (P.d1 || {}).dot + '), text "' + (P.d1 || {}).txt + '" · ' + (has(P.d1L || [], /§TALK_DEFAULT (auto|result)/).join(' | ')));
    if (want('D2')) report('D2', judge.D2(P), 'dot tapped -> off + remembered (stored ' + (P.d2a || {}).stored + '); reload -> listening ' + (P.d2b || {}).listening + ', bundle loaded ' + (P.d2b || {}).navLoaded + ' · ' + has(P.d2bL || [], /§TALK_DEFAULT boot/).join(' | '));
    if (want('D3')) report('D3', judge.D3(P), 'pill ON tap -> listening, stored ' + (P.d3a || {}).stored + '; reload -> listening ' + (P.d3b || {}).listening + ' gestures ' + (P.d3b || {}).gest + '; pill OFF tap -> stored ' + (P.d3c || {}).stored + '; reload -> listening ' + (P.d3d || {}).listening); }
  if (D) { if (want('D4')) report('D4', judgeD.D4(D), 'desktop fresh: boot listening ' + (D.d4a || {}).listening + ', bundle loaded ' + (D.d4a || {}).navLoaded + '; Find opened -> listening ' + (D.d4b || {}).listening + ', pill "' + (D.d4b || {}).txt + '" · ' + has(D.d4bL || [], /§TALK_DEFAULT auto/).join(' | '));
    if (want('D5')) report('D5', judgeD.D5(D), 'planted slow run (' + (D.WAIT * 2 + 1500) + ' ms, WAIT_MS ' + D.WAIT + ') -> spoken ' + JSON.stringify(((D.slow || {}).said || []).slice(0, 3)) + ' · ' + ((D.slow || {}).w || []).join(' | '));
    if (want('D6')) report('D6', judgeD.D6(D), 'fast run -> spoken ' + JSON.stringify(((D.fast || {}).said || []).slice(0, 2)) + ' · ' + ((D.fast || {}).w || []).join(' | ')); }
  if (G) report('D1g', judgeG(G), 'gesture limit (stub plays suspended): before the tap "' + G.a.txt + '", resumed ' + G.res0 + '; one tap -> resumed ' + G.res1 + ', "' + G.b.txt + '" · ' + has(G.aL.concat(G.bL), /§TALK_DEFAULT gesture/).join(' | '));
  if (RR) { const g = re => (has(RR.coldL, re)[0] || 'none');
    S('§MEASURE R cold: ' + g(/§PROBE_L/) + ' · ' + g(/§TALK_DEFAULT auto=/) + ' · ' + g(/§NL_VOICE model_size/) + ' · ' + g(/§TALK_WAIT .*voice model/) + ' · ' + g(/§TALK_DEFAULT result=/) + ' · dialogs ' + JSON.stringify(RR.dialogs).slice(0, 160));
    S('§MEASURE R after one tap anywhere: ' + (has(RR.afterTapL, /§TALK_DEFAULT gesture/).join(' | ') || 'none') + ' · pill "' + (RR.afterTap || {}).txt + '" · warm (model cached in the browser): ' + (has(RR.warmL, /§TALK_WAIT .*voice model/)[0] || 'none') + ' · ' + (has(RR.warmL, /§TALK_DEFAULT result=/)[0] || 'none') + ' · ' + (has(RR.warmL, /§NL_VOICE (model cached|engine)/)[0] || ''));
    report('R', judgeR(RR), 'real vosk engine + fake mic on a phone profile: consent asked once (' + RR.dialogs.length + '), listening, audio ' + RR.audio0 + ', warm start with no 2nd dialog, a declined download -> autoblock "' + (RR.declStore || {}).block + '", reload does not ask again (dialogs ' + RR.decl2Dialogs + ', bundle loaded ' + RR.decl2Nav + ')'); }
  if (MM) { S('§MEASURE M page load (desktop, software GL, HHS Office): ' + MM.loadMs + ' ms to guidMap + streaming done (not a voice wait: Talk starts after it)'); MM.rows.forEach(r => S('§MEASURE M ' + (r.kind + ' ').padEnd(28, '.') + ' ' + JSON.stringify(r.term) + ' -> ' + (r.line || 'NO §TALK_WAIT LINE'))); const ms = r => +((/ms=(\d+)/.exec(r.line || '') || [])[1]), said = r => /said=true/.test(r.line || ''), fastMax = Math.max(...MM.rows.filter(r => r.line && !said(r)).map(ms)), slowMin = Math.min(...MM.rows.filter(r => r.line && said(r)).map(ms));
    const mb = MM.rows.some(r => !r.line) ? ['a turn logged no §TALK_WAIT'] : []; if (!(MM.WAIT >= 1.5 * fastMax && MM.WAIT <= slowMin)) mb.push('WAIT_MS ' + MM.WAIT + ' is not in the measured gap: the slowest turn NOT said ' + fastMax + ' ms (x1.5 = ' + 1.5 * fastMax + '), the fastest said ' + slowMin + ' ms'); if (MM.rows.some(r => r.line && said(r) && ms(r) < MM.WAIT)) mb.push('a turn said "Please wait." before the threshold'); /* a turn that ran LONGER than WAIT_MS without saying it is a synchronous freeze (the timer cannot fire inside it): listed, not judged */
    S('§MEASURE M threshold: WAIT_MS=' + MM.WAIT + ' ms · slowest turn not said ' + fastMax + ' ms · fastest said ' + slowMin + ' ms'); report('M', mb, 'measured ' + MM.rows.length + ' voice turns on the real page (category term ' + JSON.stringify(MM.cat) + ')', MM.rows.length < 5); }
  // ───────── red controls ─────────
  let redN = 0, red = 0;
  if (!NOMUT) for (const [mut, ids, what] of [['noPhoneDefault', ['D1'], 'the phone default is never ON'], ['offNotRemembered', ['D2'], 'the OFF tap is not remembered'], ['waitRepeats', ['D5'], '"Please wait." repeated'], ['waitOnFast', ['D6'], '"Please wait." said on a fast run']]) {
    if (!ids.some(want)) continue; MUT = mut; MUTSEEN = false; redN++;
    const saved = ONLY.slice(); const r = ids[0] === 'D1' || ids[0] === 'D2' ? await runPhone() : await runDesk(); const bad = ids[0] === 'D1' ? judge.D1(r) : ids[0] === 'D2' ? judge.D2(r) : judgeD[ids[0]](r); MUT = null;
    const det = MUTSEEN && bad.length > 0; if (det) red++; else { fail++; } checks++; S((det ? 'PASS' : 'FAIL') + ' RED ' + ids[0] + '-' + mut + ' (' + what + '): mutant applied ' + MUTSEEN + ' · the probe ' + (det ? 'FAILS as it must — ' + bad.slice(0, 2).join(' | ') : 'did NOT detect it')); }
  await br.close(); srv.close();
  const verdict = fail ? 'FAIL' : (vac || red < redN) ? 'INCONCLUSIVE' : 'PASS';
  S('§P-TALK-DEFAULT checks=' + checks + ' fail=' + fail + ' red=' + red + '/' + redN + ' vacuous=' + vac + ' verdict=' + verdict); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(fail ? 1 : verdict === 'PASS' ? 0 : 2);
})().catch(e => { console.error(e); fs.writeFileSync(LOG, out.join('\n') + '\n' + String(e && e.stack || e) + '\n'); process.exit(1); });
