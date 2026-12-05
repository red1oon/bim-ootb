// ⚠ DO NOT REMOVE — Scope: the DESKTOP TAKE of the film "Talk to the ERP" (prompts/FILM_NL_TALKBOX.md PART 4). Drives the REAL erp/idempiere.html (GardenWorld / GardenAdmin) headless, software GL,
//   viewport 1920x850 with the page zoomed x1.5 (CSS `zoom` on <html>, so the 12 px help text reads at ~18 px; the screencast ignores device-scale, it records CSS pixels) → a 1920x850 screencast (the film puts a 230 px captions band under it). Writes take.log (every § line of the page with t = seconds since the footage start) + the raw screencast.
//   READ <out>/take.log AFTER EVERY RUN — the exit code is not evidence. Every name/number the film shows or says comes from this log (§FILM_FACT), never the storyboard.
// Run: node take.js <outDir> [durations.json]     (durations.json = {"<spoken text>": s, "worker:<word>": s} from voices.py; absent → an estimate, PASS 1 only)
// Real: the ERP page, the How To box, erp/howto_talk.js (the facade), nl/voice.js (the walk) and their § lines. Stubbed (a headless take has no microphone and no on-device voice — said on the end card):
//   the voice's start/stop/state/level (the mic), speechSynthesis (a stand-in whose utterances last as long as the film's audio clip), and the worker's words, fed through the real voice().final().
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = process.env.OOTB || path.join(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || 'take_out'); fs.mkdirSync(OUT, { recursive: true });
const DUR = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : null;
const TYPED = 'How do I close a Sales Order?';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.sql': 'text/plain', '.png': 'image/png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const est = t => Math.max(0.5, 0.3 + 0.07 * String(t).length);   // PASS 1 estimate only
const durOf = t => (DUR && DUR[t] != null) ? DUR[t] : est(t.replace(/^worker:/, ''));
const LOG = [], BAD = []; let T0 = null; const lines = [];
const S = (m, raw) => { const l = (raw ? '' : 't=' + ((Date.now() - T0) / 1000).toFixed(3) + ' ') + m; LOG.push(l); console.log(l); };
async function waitLine(re, from, ms) { const t = Date.now(); for (;;) { for (let i = from; i < lines.length; i++) if (re.test(lines[i].text)) return i; if (Date.now() - t > (ms || 60000)) return -1; await sleep(20); } }
const GAP = 0.5, PAUSE = 2.5;   // the worker starts 0.5 s after the app's line has been said; the walk's own pause (WALK_WAIT in nl/voice.js) is 2.5 s

(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);   // DBs are never in git: a pointer stub falls back to the main checkout's copy
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const origin = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });   // software GL: no GPU flags
  const ctx = await br.newContext({ viewport: { width: 1920, height: 850 }, deviceScaleFactor: 1, serviceWorkers: 'block', recordVideo: { dir: path.join(OUT, 'raw'), size: { width: 1920, height: 850 } } });
  await ctx.addInitScript('window.__FILM_DUR=' + JSON.stringify(DUR || {}) + ';window.__FILM_EST=' + est.toString() + ';');
  await ctx.addInitScript(() => { if (!/\/erp\/idempiere\.html/.test(location.pathname)) return;
    const voice = { name: 'Film stand-in (second Kokoro voice)', localService: true, lang: 'en-US' };
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    const ss = { getVoices: () => [voice], cancel() {}, speak(u) { const d = (window.__FILM_DUR[u.text] != null ? window.__FILM_DUR[u.text] : window.__FILM_EST(u.text)) * 1000;
      console.log('§FILM_TTS start ' + JSON.stringify(u.text) + ' dur=' + (d / 1000).toFixed(3)); setTimeout(() => { console.log('§FILM_TTS end ' + JSON.stringify(u.text)); if (u.onend) u.onend(); }, d); } };
    Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true }); });
  const page = await ctx.newPage(); const errs = [];
  page.on('console', m => { const t = m.text(); if (/§/.test(t)) lines.push({ ms: Date.now(), text: t }); });
  page.on('pageerror', e => errs.push(String(e.message)));
  page.on('dialog', d => d.dismiss());   // the one-time speech-model download consent (pre-roll only): dismissed, nothing downloaded
  await page.goto(origin + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 });
  for (let i = 0; i < 120 && !(await page.$('#erp-talk-pill')); i++) await sleep(500);
  await page.evaluate(() => { document.documentElement.style.zoom = '1.5'; }); await sleep(800);   // legibility: the whole page at 1.5x (rects below are in this zoomed viewport space = footage pixels)
  // pre-roll (NOT filmed): the first tap on Talk loads the voice code; then the mic is stubbed so the filmed tap goes straight to Listening
  await page.click('#erp-talk-pill'); for (let i = 0; i < 80 && !(await page.evaluate(() => !!(window.__erpTalk && window.__erpTalk.voiceReady))); i++) await sleep(250);
  await sleep(1500);
  await page.evaluate(() => { const v = window.__erpTalk.voice(), o = v.state; window.__ph = 'idle'; v.state = () => Object.assign({}, o(), { phase: window.__ph }); v.level = () => 0.55 + 0.4 * Math.sin(performance.now() / 170);
    v.start = () => { window.__ph = 'listening'; console.log('§FILM_MIC stub listening'); return Promise.resolve(true); }; v.stop = () => { window.__ph = 'idle'; return Promise.resolve(); }; });
  await page.evaluate(() => { document.activeElement && document.activeElement.blur && document.activeElement.blur(); const q = document.getElementById('idmp-howto-q'); if (q) q.value = ''; });
  await sleep(1200);
  const tOn = Date.now(); await page.evaluate(() => { const d = document.createElement('div'); d.id = '__sync'; d.style.cssText = 'position:fixed;inset:0;background:#ff00ff;z-index:2147483647'; document.body.appendChild(d); });
  await sleep(500); const tOff = Date.now(); await page.evaluate(() => document.getElementById('__sync').remove()); await sleep(400);
  T0 = Date.now(); S('§FILM_SYNC node_on_ms=' + tOn + ' node_off_ms=' + tOff + ' footage_t0_ms=' + T0, 1);
  const centre = async sel => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
  const tap = async (sel, label) => { const c = await centre(sel); S('§FILM_SHOT ' + label); await page.mouse.click(c[0], c[1]); };
  const card = () => page.evaluate(() => ((document.getElementById('idmp-howto-card') || {}).innerText || '').replace(/\s+/g, ' ').trim());
  const tabs = () => page.evaluate(() => JSON.stringify(window.__idmpHowto.state ? window.__idmpHowto.state() : null));   // the ERP's own state: active window id, open windows, table, record key
  S('§FILM_SHOT 0 the ERP desktop (GardenWorld, GardenAdmin) with the How To panel on the right'); await sleep(900);
  S('§FILM_FACT tenant ' + JSON.stringify(await page.evaluate(() => { const m = document.body.innerText.match(/GardenWorld[^\n]*/); return m ? m[0] : null; })));   // the header's own text
  // ── beat 1: the ? help door (Pills → ShowMe Help), then Talk ──
  await tap('#idmp-pill-trigger', '1a tap Pills'); await sleep(700); await tap('#pill-showme', '1b tap the ? help door (ShowMe Help)'); await sleep(900);
  await tap('#idmp-pill-trigger', '1c close Pills'); await sleep(500);
  const iPill = lines.length; await tap('#erp-talk-pill', '1d tap Talk'); await sleep(700);
  S('§FILM_FACT pill ' + JSON.stringify(await page.evaluate(() => ({ cls: document.getElementById('erp-talk-pill').className, txt: document.getElementById('erp-talk-txt').textContent }))));
  // the worker: askIdx = the `walk ask` line (logged the instant the app's line has been said) or null = no walk running, speak at once
  const worker = async (word, askIdx) => {
    const d = durOf('worker:' + word); if (askIdx != null) { const w = lines[askIdx].ms + GAP * 1000 - Date.now(); if (w > 0) await sleep(w); }
    S('§FILM_WORKER say ' + JSON.stringify(word) + ' dur=' + d.toFixed(3)); await sleep(d * 1000); const tCall = Date.now(), j = lines.length;
    const r = await page.evaluate(w => window.__erpTalk.voice().final(w).then(x => JSON.stringify(x)), word); S('§FILM_WORKER final ' + JSON.stringify(word) + ' -> ' + r);
    const late = askIdx != null ? (tCall - lines[askIdx].ms) / 1000 : 0; const ok = !/muted|refused|empty/.test(r) && late < PAUSE - 0.05;
    S('§FILM_WORKER check ' + JSON.stringify(word) + ' after_ask=' + late.toFixed(3) + 's ' + (ok ? 'OK' : 'BAD')); if (!ok) BAD.push(word); return j; };
  const ask = async (n, from) => { const i = await waitLine(new RegExp('§NL_VOICE walk ask ' + (n || '\\d+') + '/'), from, 40000); if (i < 0) throw new Error('no walk ask'); S('§FILM_SHOT the ERP asks: ' + lines[i].text); return i; };
  // ── beat 2: "Sales Order" → the card → "Do you want to open Sales Order?" → yes → the window opens ──
  let j = await worker('Sales Order', null);
  S('§FILM_FACT card1 ' + JSON.stringify(await card()));
  let a = await ask(null, j); j = await worker('yes', a);
  await waitLine(/§NL_VOICE say "Opening/, j, 20000); await sleep(1200);
  S('§FILM_FACT erp_state_after_open ' + await tabs()); const iL = lines.map(l => /§HELP_LINK/.test(l.text)).lastIndexOf(true); S('§FILM_FACT help_link ' + (iL >= 0 ? lines[iL].text : 'NONE'));
  // ── beat 3: "Business Partner" → "Do you want to open Business Partner?" → no → the next choice → yes ──
  a = await ask(null, j + 1); S('§FILM_SHOT the walk goes on after the window opened');   // the walk restarts after an action: wait for its first ask
  j = await worker('Business Partner', a);
  S('§FILM_FACT card2 ' + JSON.stringify(await card()));
  a = await ask(1, j); j = await worker('no', a);
  a = await ask(2, j); j = await worker('yes', a);
  await waitLine(/§NL_VOICE say "(New|Opening|Running)/, j, 20000); await sleep(1800);
  S('§FILM_FACT erp_state_after_new ' + await tabs());
  // ── beat 4: stop the walk (a real walk word), then TYPE a question into the How To box (real key sounds) ──
  a = await ask(null, j + 1); j = await worker('stop', a); await sleep(600);
  const qb = await centre('#idmp-howto-q'); const qr = await page.evaluate(() => { const r = document.getElementById('idmp-howto-q').getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); });
  S('§FILM_SHOT 4a tap the How To box rect=' + JSON.stringify(qr)); await page.mouse.click(qb[0], qb[1]); await sleep(300); await page.keyboard.press('Control+A'); await sleep(250);   // select what the box holds (the last spoken name), as a user would, then type over it
  for (let i = 0; i < TYPED.length; i++) { S('§FILM_KEY i=' + i + ' char=' + JSON.stringify(TYPED[i])); await page.keyboard.type(TYPED[i]); await sleep(i % 5 === 4 ? 120 : 75); }
  await sleep(300); const c0 = await card(); const iType = lines.length; S('§FILM_SHOT 4b Enter'); await page.keyboard.press('Enter');
  let c1 = c0; for (let i = 0; i < 100 && c1 === c0; i++) { await sleep(50); c1 = await card(); } await sleep(300); c1 = await card();
  S('§FILM_FACT typed_card ' + JSON.stringify(c1));
  const iTs = await waitLine(/§ERP_TALK typed spoken=/, iType, 4000); S('§FILM_FACT typed_spoken ' + (iTs >= 0 ? lines[iTs].text : 'NONE'));   // §G18 (4b) follow-up rule 4: a typed question is spoken while Listening
  const iTq = await waitLine(/§NL_VOICE say /, iType, 4000); if (iTq >= 0) { S('§FILM_FACT typed_say ' + lines[iTq].text); await waitLine(/§FILM_TTS end/, iTq, 15000); } else BAD.push('typed question was not spoken');
  await sleep(900);
  // ── beat 5: "Menu", then "shutdown" ONCE (the film does not close itself) ──
  j = await worker('Menu', null); a = await ask(null, j);   // after any run the walk starts again: the next word is said in its pause
  S('§FILM_FACT menu_state ' + await tabs()); S('§FILM_FACT menu_focus ' + JSON.stringify(await page.evaluate(() => ({ id: document.activeElement && document.activeElement.id, lit: !!document.querySelector('#idmp-menu-filter.erp-talk-lit') })))); j = await worker('shutdown', a); await waitLine(/§NL_VOICE say "Say it again/, j, 10000); await waitLine(/§FILM_TTS end "Say it again/, j, 10000); await sleep(1600);
  S('§FILM_SHOT end of the footage'); const tEnd = Date.now(); S('§FILM_SYNC footage_end_ms=' + tEnd + ' footage_s=' + ((tEnd - T0) / 1000).toFixed(3), 1);
  const rel = l => 't=' + ((l.ms - T0) / 1000).toFixed(3) + ' ' + l.text;
  fs.writeFileSync(path.join(OUT, 'take.log'), lines.map(rel).join('\n') + '\n' + LOG.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'take_lines.json'), JSON.stringify(lines.map(l => ({ t: (l.ms - T0) / 1000, text: l.text }))));
  S('§FILM_TAKE worker_checks_bad=' + BAD.length + (BAD.length ? ' ' + JSON.stringify(BAD) + ' -> TAKE REJECTED, run again' : ' OK') + ' pageerrors=' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''), 1);
  const vp = await page.video().path(); await ctx.close(); await br.close(); srv.close();
  fs.writeFileSync(path.join(OUT, 'video_path.txt'), vp + '\n'); console.log('video ' + vp); if (BAD.length) process.exit(3);
})().catch(e => { console.log('§FILM_TAKE FATAL ' + (e && e.stack || e)); try { fs.writeFileSync(path.join(OUT, 'take.log'), LOG.join('\n') + '\n' + lines.map(l => l.text).join('\n') + '\n'); } catch (x) { /* nothing */ } process.exit(1); });
