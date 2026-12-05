// ⚠ DO NOT REMOVE — Scope: the DESKTOP TAKE of the film "Talk to the ERP" v4 (prompts/FILM_NL_TALKBOX.md PART 4 STORYBOARD v4 / RESULT v4). Drives the REAL erp/idempiere.html (GardenWorld / GardenAdmin) headless, software GL,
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
const PREFIX = 'inv', PICK = 'Invoice Schedule', CHIP = 2, REPORT = 'Open Requisitions', DOCTYPED = '#200000';   // v4 items (probed on the real page, not in v3: the prefix list, the Report beat, a document number)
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
  await ctx.addInitScript(() => { if (!/\/erp\/idempiere\.html/.test(location.pathname)) return;   // FILM OVERLAY (not the app): a visible mouse pointer + a click ripple, because a screencast draws neither
    window.addEventListener('DOMContentLoaded', () => { const c = document.createElement('div'); c.id = '__cur'; c.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483646;pointer-events:none;display:none';
      c.innerHTML = '<svg style="position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))" width="30" height="40" viewBox="0 0 24 32"><path d="M3 2 L3 24 L8.5 19 L12.5 28.5 L16 27 L12 17.8 L19.5 17.8 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg><div id="__rip" style="position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:5px solid #ff4d6d;opacity:0;box-sizing:border-box"></div>';
      document.body.appendChild(c); let k = 1;
      const place = (x, y) => { c.style.display = 'block'; c.style.left = x + 'px'; c.style.top = y + 'px'; const r = c.getBoundingClientRect(); if (r.x > 0 && Math.abs(r.x - x) > 1) { k = x / r.x; c.style.left = (x * k) + 'px'; c.style.top = (y * k) + 'px'; } };
      new MutationObserver(ms => { ms.forEach(m => { const t = m.target; if (t.classList && t.classList.contains('erp-talk-glow') && !(m.oldValue || '').includes('erp-talk-glow')) { const r = t.getBoundingClientRect(); console.log('§FILM_GLOWROW menu=' + t.dataset.menuId + ' rect=' + JSON.stringify([r.x, r.y, r.width, r.height].map(Math.round))); } }); }).observe(document.body, { attributes: true, attributeFilter: ['class'], attributeOldValue: true, subtree: true });   // the glowing menu row's rectangle, logged the instant the class lands (the witness reads it)
      document.addEventListener('mousemove', e => place(e.clientX, e.clientY), true);
      document.addEventListener('mousedown', e => { place(e.clientX, e.clientY); const r = document.getElementById('__rip'); r.animate([{ opacity: 1, transform: 'scale(.5)' }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 500, easing: 'ease-out' }); }, true); }); });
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
  let cur = [1000, 470]; await page.mouse.move(cur[0], cur[1]);
  const glide = async (x, y) => { const p = cur; for (let i = 1; i <= 12; i++) { await page.mouse.move(p[0] + (x - p[0]) * i / 12, p[1] + (y - p[1]) * i / 12); await sleep(22); } cur = [x, y]; };   // the pointer travels (the overlay draws it), then the click
  const tap = async (sel, label) => { const c = await centre(sel); S('§FILM_SHOT ' + label); await glide(c[0], c[1]); await sleep(140); await page.mouse.click(c[0], c[1]); };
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
  const rectOf = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }, sel);
  let ki = 0; const key = async ch => { S('§FILM_KEY i=' + (ki++) + ' char=' + JSON.stringify(ch)); await page.keyboard.type(ch); };
  const nav = async k => { S('§FILM_NAV key=' + k + ' i=' + (ki++)); await page.keyboard.press(k); };
  const listRows = () => page.evaluate(() => [...document.querySelectorAll('#erp-talk-list .r')].map(r => { const b = r.querySelector('.erp-band'); return r.textContent.trim() + ' [' + (b ? (b.getAttribute('aria-label') || b.title) : '') + ']'; }));
  // the worker speaks a NAME: the recogniser's own interim words reach the box first (voice().interim → the list narrows), then the final
  const workerName = async (word, askIdx) => {
    const d = durOf('worker:' + word), ws = word.split(' ');
    if (askIdx != null) { const w = lines[askIdx].ms + GAP * 1000 - Date.now(); if (w > 0) await sleep(w); }
    S('§FILM_WORKER say ' + JSON.stringify(word) + ' dur=' + d.toFixed(3)); const t0 = Date.now();
    for (let k = 1; k < ws.length; k++) { const at = t0 + d * 1000 * (k / ws.length) * 0.9 - Date.now(); if (at > 0) await sleep(at); const part = ws.slice(0, k).join(' '); S('§FILM_WORKER interim ' + JSON.stringify(part)); await page.evaluate(p => window.__erpTalk.voice().interim(p), part); }
    const rest = t0 + d * 1000 - Date.now(); if (rest > 0) await sleep(rest);
    const tCall = Date.now(), j = lines.length; const r = await page.evaluate(w => window.__erpTalk.voice().final(w).then(x => JSON.stringify(x)), word); S('§FILM_WORKER final ' + JSON.stringify(word) + ' -> ' + r);
    const late = askIdx != null ? (tCall - lines[askIdx].ms) / 1000 : 0; const ok = !/muted|refused|empty/.test(r) && late < PAUSE - 0.05;
    S('§FILM_WORKER check ' + JSON.stringify(word) + ' after_ask=' + late.toFixed(3) + 's ' + (ok ? 'OK' : 'BAD')); if (!ok) BAD.push(word); return j; };
  // ── beat 2: TYPE a short prefix → the narrowing list with its colour bands → ↓ to a row → Enter → the card fills, the menu row glows, the chips appear, the ERP says its sentence ──
  const qb = await centre('#idmp-howto-q'); const qr = await rectOf('#idmp-howto-q'); S('§FILM_SHOT 2a tap the How To box rect=' + JSON.stringify(qr)); await glide(qb[0], qb[1]); await sleep(140); await page.mouse.click(qb[0], qb[1]); await sleep(400);
  const iList = lines.length;
  for (let i = 0; i < PREFIX.length; i++) { await key(PREFIX[i]); await sleep(i === PREFIX.length - 1 ? 150 : 150); }
  await waitLine(new RegExp('§ERP_TALK list q="' + PREFIX + '" n=\\d+'), iList, 4000); await sleep(1200);
  const rows = await listRows(); S('§FILM_FACT list_rows ' + JSON.stringify(rows)); S('§FILM_SHOT 2b list rect=' + JSON.stringify(await rectOf('#idmp-howto')));
  const want = rows.findIndex(r => r.startsWith(PICK + ' [')); if (want < 0) throw new Error('the row ' + PICK + ' is not in the list ' + JSON.stringify(rows));
  for (let i = 0; i <= want; i++) { await nav('ArrowDown'); await sleep(380); }
  await sleep(500); const iPick = lines.length; await nav('Enter');
  await waitLine(/§ERP_TALK chips n=/, iPick, 6000); await sleep(500);
  S('§FILM_FACT card_pick ' + JSON.stringify(await card())); S('§FILM_FACT chips ' + JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#erp-talk-chips button')].map(b => b.textContent.trim()))));
  S('§FILM_FACT glow_rect ' + JSON.stringify(await rectOf('#idmp-tree .idmp-row.erp-talk-glow')));
  const iTs = await waitLine(/§ERP_TALK typed spoken=/, iPick, 4000); S('§FILM_FACT typed_spoken ' + (iTs >= 0 ? lines[iTs].text : 'NONE'));
  const iTq = await waitLine(/§NL_VOICE say /, iPick, 4000); if (iTq >= 0) { S('§FILM_FACT typed_say ' + lines[iTq].text); await waitLine(/§FILM_TTS end/, iTq, 15000); } else BAD.push('typed pick was not spoken');
  await sleep(300);
  S('§FILM_FACT walk_after_pick ' + JSON.stringify(lines.slice(iPick).filter(l => /walk (start|ask)/.test(l.text)).map(l => l.text)));
  // ── beat 3: TAP a chip (the pointer travels, the click ripples) ──
  const chipSel = '#erp-talk-chips button:nth-child(' + CHIP + ')'; const iChip = lines.length; await sleep(300);
  S('§FILM_FACT chip_rect ' + JSON.stringify(await rectOf(chipSel))); await tap(chipSel, '3 tap the chip ' + CHIP);
  await waitLine(/§HELP_NEW opened|§HELP_LINK/, iChip, 10000); await sleep(1800);
  S('§FILM_FACT chip_lines ' + JSON.stringify(lines.slice(iChip).filter(l => /§ERP_TALK (chip|act|run)|§HELP_LINK|§HELP_NEW/.test(l.text)).map(l => l.text))); S('§FILM_FACT erp_state_after_chip ' + await tabs());
  S('§FILM_FACT walk_after_chip ' + JSON.stringify(lines.slice(iChip).filter(l => /walk (start|ask)/.test(l.text)).map(l => l.text)));
  // ── beat 4: the worker SPEAKS a report name (the list narrows on the interim words) → "X: a report." → "Do you want to run X?" → yes → its dialog ──
  const walking = lines.slice(iChip).some(l => /walk ask/.test(l.text));
  let j = await workerName(REPORT, null); const iR = j;
  S('§FILM_FACT card_report ' + JSON.stringify(await card())); let a = await ask(null, j); j = await worker('yes', a);
  await waitLine(/§NL_VOICE say "(New|Opening|Running)/, j, 20000); await sleep(1000);
  S('§FILM_FACT erp_state_after_run ' + await tabs()); const iL = lines.map(l => /§HELP_LINK/.test(l.text)).lastIndexOf(true); S('§FILM_FACT help_link ' + (iL >= 0 ? lines[iL].text : 'NONE'));
  S('§FILM_FACT proc_dialog ' + JSON.stringify(await page.evaluate(() => { const c = document.getElementById('idmp-content'); return { h3: ((c && c.querySelector('h3')) || {}).textContent || null, text: ((c && c.innerText) || '').replace(/\s+/g, ' ').slice(0, 140), status: ((document.getElementById('idmp-status') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 80) }; })));
  // ── beat 5: "what can I say" — the spoken choices line (said when the ERP is quiet: after "Running X." the card has no more offers, so no walk runs) ──
  await waitLine(/§FILM_TTS end "Running/, j, 15000); await sleep(1500);
  j = await worker('what can I say', null); await waitLine(/§NL_VOICE say "Say /, j, 10000); await waitLine(/§FILM_TTS end "Say /, j, 15000); await sleep(700);
  S('§FILM_FACT flat_first ' + JSON.stringify(await page.evaluate(() => { const rows = [...document.querySelectorAll('#idmp-tree .idmp-row.leaf')].map(r => (r.textContent || '').replace(/^[^\p{L}\p{N}]+/u, '').trim()), f = window.__erpTalk.facade.flat().filter(t => window.__erpTalk.facade.KEYS.indexOf(t) < 0).slice(0, 6); return { first: f, all_leaves: f.every(n => rows.indexOf(n) >= 0), leaves: rows.length }; })));
  // ── beat 6: the walk ends (a real walk word) · tap Talk (stop listening) · TYPE a document number: `#<number>` opens that document read-only, and with no session typing stays silent · tap Talk again ──
  await tap('#erp-talk-pill', '6a tap Talk (stop listening)'); await sleep(600);
  S('§FILM_FACT pill_idle ' + JSON.stringify(await page.evaluate(() => ({ cls: document.getElementById('erp-talk-pill').className, txt: document.getElementById('erp-talk-txt').textContent }))));
  const qb2 = await centre('#idmp-howto-q'); await glide(qb2[0], qb2[1]); await sleep(140); await page.mouse.click(qb2[0], qb2[1]); await sleep(250); await page.keyboard.press('Control+A'); await sleep(250);
  S('§FILM_SHOT 6b typed document number rect=' + JSON.stringify(qr)); const iDoc = lines.length;
  for (let i = 0; i < DOCTYPED.length; i++) { await key(DOCTYPED[i]); await sleep(i % 5 === 4 ? 120 : 90); }
  await sleep(300); S('§FILM_SHOT 6c Enter'); S('§FILM_SHOT 6c panel rect=' + JSON.stringify(await rectOf('#idmp-howto'))); await nav('Enter');
  await waitLine(/§HELP_DOC (open|number)/, iDoc, 6000); await sleep(1300);
  S('§FILM_FACT doc_card ' + JSON.stringify(await card())); S('§FILM_FACT erp_state_after_doc ' + await tabs());
  const iDs = await waitLine(/§ERP_TALK typed spoken=/, iDoc, 3000); S('§FILM_FACT doc_typed_spoken ' + (iDs >= 0 ? lines[iDs].text : 'NONE'));
  const iDq = await waitLine(/§NL_VOICE say /, iDoc, 1500); if (iDq >= 0) { S('§FILM_FACT doc_say ' + lines[iDq].text); BAD.push('the document number was spoken'); }
  await tap('#erp-talk-pill', '6d tap Talk (listening again)'); await sleep(700);
  // ── beat 7: "reset" → "Starting over." ──
  j = await worker('reset', null); await waitLine(/§NL_VOICE say "Starting over/, j, 10000); await waitLine(/§FILM_TTS end "Starting over/, j, 15000); await sleep(1500);
  S('§FILM_FACT after_reset ' + JSON.stringify({ card: await card(), box: await page.evaluate(() => document.getElementById('idmp-howto-q').value) }));
  S('§FILM_SHOT end of the footage'); const tEnd = Date.now(); S('§FILM_SYNC footage_end_ms=' + tEnd + ' footage_s=' + ((tEnd - T0) / 1000).toFixed(3), 1);
  const rel = l => 't=' + ((l.ms - T0) / 1000).toFixed(3) + ' ' + l.text;
  fs.writeFileSync(path.join(OUT, 'take.log'), lines.map(rel).join('\n') + '\n' + LOG.join('\n') + '\n');
  fs.writeFileSync(path.join(OUT, 'take_lines.json'), JSON.stringify(lines.map(l => ({ t: (l.ms - T0) / 1000, text: l.text }))));
  S('§FILM_TAKE worker_checks_bad=' + BAD.length + (BAD.length ? ' ' + JSON.stringify(BAD) + ' -> TAKE REJECTED, run again' : ' OK') + ' pageerrors=' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''), 1);
  const vp = await page.video().path(); await ctx.close(); await br.close(); srv.close();
  fs.writeFileSync(path.join(OUT, 'video_path.txt'), vp + '\n'); console.log('video ' + vp); if (BAD.length) process.exit(3);
})().catch(e => { console.log('§FILM_TAKE FATAL ' + (e && e.stack || e)); try { fs.writeFileSync(path.join(OUT, 'take.log'), LOG.join('\n') + '\n' + lines.map(l => l.text).join('\n') + '\n'); } catch (x) { /* nothing */ } process.exit(1); });
