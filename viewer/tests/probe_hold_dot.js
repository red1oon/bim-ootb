// ⚠ DO NOT REMOVE — PROBE P-HOLD-DOT (prompts/NLP_GUIDED_CATEGORIES.md "VOLUME + HOLD WHILE SPEAKING", 2026-12-12).
// ISSUE it proves or disproves: owner — "the hold-talk back to make it listen midway is not visible to hold as barging in won't happen while
//   it is talking": hold-to-talk lived only on the Talk pill; with no pill on screen the only control was the 12-px dot (tap = stop).
// Real viewer page (headless, Pixel 5 emulation, software GL, own static server), the voice = the documented test seam window.__findTalkTest
// with a speaker that keeps talking until released. Talk folded to audio size (no pill) → "louder" makes the app speak ("Louder.", no panel opens; "help" would open the Menu = the pill, where hold already lives) →
//   H1 the dot is visible, labelled "Hold to talk", ≥ 40 px both ways      H2 a hold on the dot logs `§NL_VOICE hold start cut=true` + the speech cut
//   H3 after the hold the dot is small again and tap = stop still works (`§FIND_TALK dot tap -> stop`)
// Red control: the page served with the dot's holdToTalk line removed must fail H2.
// USE: node viewer/tests/probe_hold_dot.js BLD_DIR LOGFILE     (BLD_DIR holds <B>_extracted.db + <B>_library.db; B = env BLD or HHS_Office_Federated)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const [BLD_DIR, LOG] = process.argv.slice(2); const BLD = process.env.BLD || 'HHS_Office_Federated';
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.sql': 'text/plain' };
const DOT_HOLD = "      if (!dot.__hold && W.NLVoice && W.NLVoice.holdToTalk) dot.__hold = W.NLVoice.holdToTalk(dot, { get: function () { return vc; }, ensure: ensure }); }";
let MUT = false;
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); let f = u.startsWith('/buildings/') ? path.join(BLD_DIR, path.basename(u)) : path.join(ROOT, u);
  fs.readFile(f, (err, buf) => { if (err) { res.writeHead(404); return res.end(); }
    if (MUT && u === '/viewer/find_talk.js') { const s = buf.toString(); if (s.split(DOT_HOLD).length !== 2) console.log('§P_HOLD_DOT mutation pattern not found'); buf = Buffer.from(s.replace(DOT_HOLD, '      }')); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(buf); });
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function run(puppeteer, port, mut, log) {
  MUT = mut; const tag = mut ? 'MUT' : 'REAL';
  const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 900000, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'phd-')), args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
  const R = { tag };
  try {
    const pg = await b.newPage(); await pg.emulate(puppeteer.KnownDevices['Pixel 5']); const logs = [];
    pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('§PAGEERROR ' + e.message));
    await pg.evaluateOnNewDocument(() => { window.__said = []; window.__stub = { cb: null }; window.__release = null;
      const say = t => { window.__said.push(t); return new Promise(r => { window.__release = r; }); }; say.cancel = () => { if (window.__release) { const r = window.__release; window.__release = null; r(); window.__cut = (window.__cut || 0) + 1; } };
      window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async () => {}, level: () => 0.5 } }; });
    await pg.goto(`http://localhost:${port}/viewer/viewer.html?db=/buildings/${BLD}_extracted.db`, { waitUntil: 'domcontentloaded', timeout: 180000 });
    for (let i = 0; i < 1500; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(200); }
    await sleep(2000);
    if (!(await pg.evaluate(() => !!window.__stub.cb))) {
      await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
      await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
      await pg.evaluate(() => { if (!window.__stub.cb) document.getElementById('find-talk-pill').click(); }); for (let i = 0; i < 100 && !(await pg.evaluate(() => !!window.__stub.cb)); i++) await sleep(100); }
    R.talk = await pg.evaluate(() => !!window.__stub.cb);
    await pg.evaluate(() => window.__findTalk && window.__findTalk.setSize('audio', 'probe')); await sleep(500);
    pg.evaluate(() => window.__stub.cb.final('louder')).catch(() => {});   // the app answers and keeps speaking (the speaker hangs)
    for (let i = 0; i < 50 && !(await pg.evaluate(() => !!window.__release)); i++) await sleep(100);
    for (let i = 0; i < 50 && !(await pg.evaluate(() => { const e = document.getElementById('find-talk-dot'); return !!e && e.classList.contains('hold') && getComputedStyle(e).display !== 'none'; })); i++) await sleep(100);
    const d = await pg.evaluate(() => { const e = document.getElementById('find-talk-dot'), r = e.getBoundingClientRect(); return { shown: getComputedStyle(e).display !== 'none', hold: e.classList.contains('hold'), text: e.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    R.trail = logs.filter(l => /§FIND_TALK (size|dot)|§NL_VOICE (say|off|listening|timer)|speaking/.test(l)).slice(-12).map(l => l.slice(0, 120));
    R.h1 = d; R.H1 = d.shown && d.hold && /Hold to talk/i.test(d.text) && d.w >= 40 && d.h >= 40;
    R.top = await pg.evaluate((x, y) => { const e = document.elementFromPoint(x, y); return e ? (e.id || e.tagName) : null; }, d.x, d.y);
    const n0 = logs.length; await pg.touchscreen.touchStart(d.x, d.y); await sleep(900); await pg.touchscreen.touchEnd(); await sleep(600);
    const after = logs.slice(n0); R.holdLines = after.filter(l => /hold start|hold end|hold listen/.test(l)).slice(0, 4);
    R.cut = await pg.evaluate(() => window.__cut || 0);
    R.H2 = after.some(l => /§NL_VOICE hold start cut=true/.test(l)) && R.cut > 0;
    const d2 = await pg.evaluate(() => { const e = document.getElementById('find-talk-dot'); return { hold: e.classList.contains('hold'), shown: getComputedStyle(e).display !== 'none' }; });
    R.h3dot = d2; await pg.evaluate(() => document.getElementById('find-talk-dot').click()); await sleep(500);
    R.H3 = !d2.hold && logs.some(l => /§FIND_TALK dot tap -> stop/.test(l));
    R.errs = logs.filter(l => /§PAGEERROR/.test(l)).slice(0, 3);
  } catch (e) { R.fail = e.message; } finally { await b.close(); }
  log('§P_HOLD_DOT ' + JSON.stringify(R)); return R;
}
(async () => {
  let puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); }
  const port = 8693; await new Promise(r => server.listen(port, '127.0.0.1', r));
  const out = fs.createWriteStream(LOG), log = s => { out.write(s + '\n'); console.log(s.slice(0, 400)); };
  const real = await run(puppeteer, port, false, log), mut = await run(puppeteer, port, true, log);
  server.close();
  const ok = real.talk && real.H1 && real.H2 && real.H3 && !(real.errs || []).length, red = mut.talk && !mut.H2;
  const v = !real.talk ? 'INCONCLUSIVE' : ok && red ? 'PASS' : 'FAIL';
  log(`§P-HOLD-DOT H1=${real.H1} H2=${real.H2} H3=${real.H3} red=${red ? 'caught' : 'MISSED'} verdict=${v}`);
  await new Promise(r => out.end(r)); process.exit(v === 'PASS' ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
