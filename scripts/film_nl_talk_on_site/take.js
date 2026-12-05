// ⚠ DO NOT REMOVE — Scope: the PHONE TAKE of the film "NL Talk on site" (prompts/FILM_NL_TALKBOX.md PART 3). Drives the REAL viewer + Talk panel headless, phone profile 456x933,
//   HHS Office, software GL, and writes take.log (every § line of the page with its time t = seconds since the footage start) + the raw screencast.
//   READ <out>/take.log AFTER EVERY RUN — the exit code is not evidence. Every number/answer the film shows or says comes from this log (§FILM_FACT lines), never the storyboard.
// Run: node take.js <outDir> [durations.json]      (durations.json = {"<spoken text>": seconds} measured from the Kokoro clips; absent → an estimate, used for PASS 1 only)
// What is real: the viewer, the Talk panel, the NL core, the voice walk code (nl/voice.js) and its § lines.  What is stubbed (a headless take has no microphone and no voice — said on the end card):
//   __nlVoice.start/stop/state/level (the mic), speechSynthesis (a stand-in on-device voice whose utterances last as long as the film's audio clip, so the walk runs at the film's speed),
//   the worker's replies (we call __nlVoice.final(word) the way the recogniser would, after the worker clip has played).
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = process.env.OOTB || path.join(__dirname, '..', '..'), BLD = process.env.BLD_DIR || path.join(os.homedir(), 'bim-ootb', 'viewer', 'buildings');
const OUT = path.resolve(process.argv[2] || 'take_out'); fs.mkdirSync(OUT, { recursive: true });
const DUR = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')) : null;
const DB = 'HHS_Office_Federated_extracted.db', QUESTION = 'how many doors on level 2', WORKER = { no: 'no', yes: 'yes', exact: 'show slabs' };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const est = t => Math.max(0.5, 0.3 + 0.07 * String(t).length);   // PASS 1 estimate only
const durOf = t => (DUR && DUR[t] != null) ? DUR[t] : est(t.replace(/^worker:/, ''));
const LOG = []; let T0 = null;
const nowS = () => T0 == null ? -1 : (Date.now() - T0) / 1000;
const S = (m, raw) => { const l = (raw ? '' : 't=' + nowS().toFixed(3) + ' ') + m; LOG.push(l); console.log(l); };
const BAD = []; const lines = [];   // every § console line of the page, with its node time (ms)
async function waitLine(re, from, ms) { const t = Date.now(); for (;;) { for (let i = from; i < lines.length; i++) if (re.test(lines[i].text)) return i; if (Date.now() - t > (ms || 60000)) return -1; await sleep(20); } }

(async () => {
  const srv = http.createServer((req, rsp) => { const p = decodeURIComponent(req.url.split('?')[0]); let f = path.join(ROOT, p); if (p.startsWith('/viewer/buildings/') && !fs.existsSync(f)) f = path.join(BLD, p.slice(18));
    fs.readFile(f, (e, b) => { if (e) { rsp.writeHead(404); rsp.end('404'); return; } rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); rsp.end(b); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const origin = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });   // software GL: no GPU flags
  const ctx = await br.newContext({ viewport: { width: 456, height: 933 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block',
    recordVideo: { dir: path.join(OUT, 'raw'), size: { width: 456, height: 933 } },
    userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36' });
  // the stand-in on-device voice, only inside the NL frame: an utterance lasts as long as the film's clip for that text
  await ctx.addInitScript('window.__FILM_DUR=' + JSON.stringify(DUR || {}) + ';window.__FILM_EST=' + est.toString() + ';');
  await ctx.addInitScript(() => { if (!/\/nl\/index\.html/.test(location.pathname)) return;
    const voice = { name: 'Film stand-in (second Kokoro voice)', localService: true, lang: 'en-US' };
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    const ss = { getVoices: () => [voice], cancel() {}, speak(u) { const d = (window.__FILM_DUR[u.text] != null ? window.__FILM_DUR[u.text] : window.__FILM_EST(u.text)) * 1000;
      console.log('§FILM_TTS start ' + JSON.stringify(u.text) + ' dur=' + (d / 1000).toFixed(3)); setTimeout(() => { console.log('§FILM_TTS end ' + JSON.stringify(u.text)); if (u.onend) u.onend(); }, d); } };
    Object.defineProperty(window, 'speechSynthesis', { value: ss, configurable: true }); });
  const page = await ctx.newPage(); const errs = [];
  page.on('console', m => { const t = m.text(); if (/§/.test(t)) lines.push({ ms: Date.now(), text: t }); });
  page.on('pageerror', e => errs.push(String(e.message)));
  await page.goto(origin + '/viewer/viewer.html?db=buildings/' + DB, { waitUntil: 'domcontentloaded' });
  let ready = false; for (let i = 0; i < 3000 && !ready; i++) { await sleep(100); ready = await page.evaluate(() => !!(window.APP && window.APP.guidMap && Object.keys(window.APP.guidMap).length > 0 && window.APP.streaming === false && window._mainPillActions && window._mainPillActions.length > 0)).catch(() => false); }
  if (!ready) { S('§FILM_SHOT FATAL viewer never ready', 1); fs.writeFileSync(path.join(OUT, 'take.log'), LOG.join('\n') + '\n'); process.exit(1); }
  await sleep(2500);   // settle (first render, labels)
  // sync marker: a magenta full-frame flash, found later in the screencast, maps node time → video time
  const tOn = Date.now(); await page.evaluate(() => { const d = document.createElement('div'); d.id = '__sync'; d.style.cssText = 'position:fixed;inset:0;background:#ff00ff;z-index:2147483647'; document.body.appendChild(d); });
  await sleep(500); const tOff = Date.now(); await page.evaluate(() => document.getElementById('__sync').remove()); await sleep(400);
  T0 = Date.now(); S('§FILM_SYNC node_on_ms=' + tOn + ' node_off_ms=' + tOff + ' footage_t0_ms=' + T0, 1);
  S('§FILM_SHOT 0 viewer with the model: ' + await page.evaluate(() => 'building=' + APP.activeBuilding + ' guidMap=' + Object.keys(APP.guidMap).length));
  await sleep(800);
  // ── beat 1: Menu → Help → Talk row (real taps), then close Help (it stays open over the panel by design: "the panel stays open" help_panel.js) ──
  const centre = async sel => page.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
  let c = await centre('#mobile-trigger'); S('§FILM_SHOT 1a tap Menu (the ⋯ button)'); await page.mouse.click(c[0], c[1]); await sleep(1100);
  c = await centre('#pill-help'); S('§FILM_SHOT 1b tap Help'); await page.mouse.click(c[0], c[1]); await sleep(1100);
  const talkRow = await page.evaluate(() => { const r = [...document.querySelectorAll('#cmd-palette .cmd-row')].find(x => x.textContent.trim() === 'Talk'); if (!r) return null; const b = r.getBoundingClientRect(); return [b.x + 60, b.y + b.height / 2]; });
  if (!talkRow) { S('§FILM_SHOT FATAL no Talk row in the Help panel'); process.exit(1); }
  const iTalk = lines.length; S('§FILM_SHOT 1c tap the Talk row'); await page.mouse.click(talkRow[0], talkRow[1]);
  await waitLine(/§NL_SHEET open/, iTalk, 20000); await sleep(900);
  c = await centre('#cmd-close'); S('§FILM_SHOT 1d close Help (the panel is under it)'); await page.mouse.click(c[0], c[1]); await sleep(700);
  const fr = page.frames().find(f => /nl\/index\.html\?sheet=1/.test(f.url())); if (!fr) { S('§FILM_SHOT FATAL no Talk frame'); process.exit(1); }
  let status = ''; for (let i = 0; i < 900; i++) { status = await fr.evaluate(() => (document.getElementById('status') || {}).textContent || '').catch(() => ''); if (/^linked to the viewer/.test(status)) break; await sleep(100); }
  S('§FILM_SHOT 1e panel open, status=' + JSON.stringify(status)); S('§FILM_FACT status ' + JSON.stringify(status));
  for (let i = 0; i < 300; i++) { if (await fr.evaluate(() => !document.getElementById('oq').disabled)) break; await sleep(100); }
  await sleep(1200);   // the viewer reads the status line
  // ── beat 2: tap the box, type the question with real key timing, Enter, the answer ──
  const bb = await (await fr.$('#oq')).boundingBox(); S('§FILM_SHOT 2a tap the box rect=' + JSON.stringify([bb.x, bb.y, bb.width, bb.height].map(Math.round))); await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2); await sleep(500);
  for (let i = 0; i < QUESTION.length; i++) { S('§FILM_KEY i=' + i + ' char=' + JSON.stringify(QUESTION[i])); await page.keyboard.type(QUESTION[i]); await sleep(i % 5 === 4 ? 150 : 85); }
  await sleep(450); const iAns = lines.length; S('§FILM_SHOT 2b Enter'); await page.keyboard.press('Enter');
  const ia = await waitLine(/§NL_TAB answer/, iAns, 15000); let ans = '';   // the answer line first (#oneAns still holds the status text until then)
  for (let i = 0; i < 100; i++) { ans = await fr.evaluate(() => document.getElementById('oneAns').textContent || ''); if (/^There are \d/.test(ans)) break; await sleep(50); }
  S('§FILM_SHOT 2c answer shown ' + JSON.stringify(ans) + ' (' + ((lines[ia] || {}).text || 'no §NL_TAB answer line') + ')'); S('§FILM_FACT answer ' + JSON.stringify(ans));
  await sleep(1700);
  // ── beat 3: swipe the handle down → the pill; tap the pill → Listening (stub mic: a deterministic moving level) ──
  const hb = await (await fr.$('#sheetHandle')).boundingBox(); S('§FILM_SHOT 3a swipe the handle down');
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.mouse.down(); await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2 + 120, { steps: 8 }); await page.mouse.up();
  await sleep(1300);
  await fr.evaluate(() => { const v = window.__nlVoice, o = v.state; window.__ph = 'idle'; v.state = () => Object.assign({}, o(), { phase: window.__ph }); v.level = () => 0.55 + 0.4 * Math.sin(performance.now() / 170);
    v.start = () => { window.__ph = 'listening'; window.dispatchEvent(new CustomEvent('nlvoice', { detail: { kind: 'listening' } })); console.log('§FILM_MIC stub listening'); return Promise.resolve(true); };
    v.stop = () => { window.__ph = 'idle'; window.dispatchEvent(new CustomEvent('nlvoice', { detail: { kind: 'stopped' } })); }; });
  const pb = await (await fr.$('#talkPill')).boundingBox(); const iPill = lines.length; S('§FILM_SHOT 3b tap the Talk pill'); await page.mouse.click(pb.x + pb.width / 2, pb.y + pb.height / 2);
  S('§FILM_FACT pill ' + JSON.stringify(await fr.evaluate(() => ({ cls: document.getElementById('talkPill').className, txt: document.getElementById('pillTxt').textContent }))));
  // ── beat 4: the app asks (walk), the worker answers after each ask has been said ──
  const GAP = 0.25;   // the worker starts 0.25 s after the app's line has been said; the app's own pause (WALK_WAIT) is 1.6 s, so the clip + gap must fit in it
  const worker = async (word, askIdx) => {   // askIdx = the `walk ask` line, logged the instant the app's line has been said
    const d = durOf('worker:' + word); if (GAP + d > 1.5) S('§FILM_WORKER WARN clip ' + d.toFixed(3) + ' s does not fit the app\'s 1.6 s pause');
    const wait = lines[askIdx].ms + GAP * 1000 - Date.now(); if (wait > 0) await sleep(wait);
    S('§FILM_WORKER say ' + JSON.stringify(word) + ' dur=' + d.toFixed(3)); await sleep(d * 1000); const j = lines.length;
    const tCall = Date.now(); const r = await fr.evaluate(w => window.__nlVoice.final(w).then(x => JSON.stringify(x)), word); S('§FILM_WORKER final ' + JSON.stringify(word) + ' -> ' + r);
    const late = (tCall - lines[askIdx].ms) / 1000;   // seconds from the app's line ending to the recogniser's final() CALL (final() itself returns after the app has said its reply): must stay inside the app's 1.6 s pause
    const ok = !/muted|refused|empty/.test(r) && late < 1.55; S('§FILM_WORKER check ' + JSON.stringify(word) + ' after_ask=' + late.toFixed(3) + 's ' + (ok ? 'OK' : 'BAD')); if (!ok) BAD.push(word); return { j }; };
  let i1 = await waitLine(/§NL_VOICE walk ask 1\//, iPill, 40000); S('§FILM_SHOT 4a the app asks the first choice: ' + (lines[i1] || {}).text);
  const w1 = await worker(WORKER.no, i1);                     // "no" → the next choice
  const i2 = await waitLine(/§NL_VOICE walk ask 2\//, w1.j, 20000); S('§FILM_SHOT 4b the app asks the second choice: ' + (lines[i2] || {}).text);
  const w2 = await worker(WORKER.no, i2);                     // "no" again → the next choice
  const i3 = await waitLine(/§NL_VOICE walk ask 3\//, w2.j, 20000); S('§FILM_SHOT 4b2 the app asks the third choice: ' + (lines[i3] || {}).text);
  const w2b = await worker(WORKER.yes, i3);                   // "yes" → run it, the app says the answer
  const iSay = await waitLine(/§NL_VOICE say /, w2b.j, 20000); S('§FILM_SHOT 4c the app says the answer: ' + (lines[iSay] || {}).text);
  const iAsk3 = await waitLine(/§NL_VOICE walk ask /, iSay, 30000); S('§FILM_SHOT 4d the walk goes on (pill state): ' + (lines[iAsk3] || {}).text);
  const w3 = await worker(WORKER.exact, iAsk3);               // an exact request, said in the pause
  const iSay2 = await waitLine(/§NL_VOICE say /, w3.j, 20000); S('§FILM_SHOT 5a the app says: ' + (lines[iSay2] || {}).text);
  await waitLine(/§FILM_TTS end/, iSay2, 20000); await sleep(400);
  const fe = lines.map(l => /§FOCUS_ELEM guids=(\d+) lit=(\d+)/.exec(l.text)).filter(Boolean).pop(), sel = lines.map(l => /§NL_TAB select n=(\d+)/.exec(l.text)).filter(Boolean).pop();
  S('§FILM_FACT slabs selected=' + (sel ? sel[1] : 'NONE') + ' lit_in_3d=' + (fe ? fe[2] : 'NONE'));   // from the viewer's own §NL_TAB select / §FOCUS_ELEM lines
  await sleep(2600); S('§FILM_SHOT 6 end of the phone footage');
  const tEnd = Date.now(); S('§FILM_SYNC footage_end_ms=' + tEnd + ' footage_s=' + ((tEnd - T0) / 1000).toFixed(3), 1);
  // the take log: every § line of the page, then the film facts
  const rel = l => 't=' + ((l.ms - T0) / 1000).toFixed(3) + ' ' + l.text;
  fs.writeFileSync(path.join(OUT, 'take.log'), lines.filter(l => !/§NL_PORT query|§NL_TAB layout/.test(l.text)).map(rel).join('\n') + '\n' + LOG.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'take_lines.json'), JSON.stringify(lines.map(l => ({ t: (l.ms - T0) / 1000, text: l.text }))));
  S('§FILM_TAKE worker_checks_bad=' + BAD.length + (BAD.length ? ' ' + JSON.stringify(BAD) + ' -> TAKE REJECTED, run again' : ' OK') + ' pageerrors=' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''), 1);
  const vp = await page.video().path(); await ctx.close(); await br.close(); srv.close();
  fs.writeFileSync(path.join(OUT, 'video_path.txt'), vp + '\n'); console.log('video ' + vp); if (BAD.length) process.exit(3);
})().catch(e => { console.log('§FILM_TAKE FATAL ' + (e && e.stack || e)); process.exit(1); });
