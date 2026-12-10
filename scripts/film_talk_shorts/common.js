// ⚠ DO NOT REMOVE — Scope: the shared take harness of the two theme shorts (prompts/FILM_NL_TALKBOX.md PART 6). READ <out>/take.log AFTER EVERY RUN — the exit code is not evidence.
//   Same pipeline as scripts/film_erp_talk_desktop (take → voices → build → facts check → film witness → ASR); this file is the part the two takes share: the static server, the headless browser with software GL
//   (no GPU flags, never headed), the recorder, the `§` collector (every page's § lines with t = seconds since the footage start), the film-only pointer overlay and the worker's speech.
//   STUBBED (a headless take has no microphone and no on-device voice — said on the closing card): the recogniser (the documented test seam window.__findTalkTest.engine, fed through the engine's own `final()`),
//   and the speaker (window.__findTalkTest.say: a stand-in whose utterances last as long as the film's audio clip). REAL: the viewer page, Find ▸ Ask, find_talk.js, nl/voice.js, their § lines, the ERP page.
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = process.env.OOTB || path.join(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.sql': 'text/plain', '.png': 'image/png' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const GAP = 0.5, PAUSE = 2.5;   // the person starts 0.5 s after the app's line has been said; the walk's own pause (WALK_WAIT in nl/voice.js) is 2.5 s
const W = +(process.env.FILM_W || 1280), H = +(process.env.FILM_H || 567);   // the screencast is recorded at 1280x567 and scaled x1.5 to the 1920x850 footage area of the film (software GL paints a panel over the 3D canvas ~2x slower at 1920x850: measured 2026-12-06)

async function open(outDir, durFile) {
  const OUT = path.resolve(outDir); fs.mkdirSync(OUT, { recursive: true });
  const DUR = durFile ? JSON.parse(fs.readFileSync(durFile, 'utf8')) : null;
  const est = t => Math.max(0.5, 0.3 + 0.07 * String(t).length);   // PASS 1 estimate only
  const durOf = t => (DUR && DUR[t] != null) ? DUR[t] : est(String(t).replace(/^worker:/, ''));
  const LOG = [], BAD = [], lines = []; const T = { t0: null };   // T.t0 = the page's own clock at the footage start (§FILM_MARK t0)
  const S = (m, raw) => { const l = (raw ? '' : 't=' + ((Date.now() - T.t0) / 1000).toFixed(3) + ' ') + m; LOG.push(l); console.log(l); };
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);   // DBs are never in git: a pointer stub / missing file falls back to the main checkout's copy
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', ...(process.env.FILM_CACHE ? { 'Cache-Control': 'max-age=3600' } : {}) }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const origin = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'].concat(process.env.FILM_MEMINFO ? ['--enable-precise-memory-info'] : []) });   // PART 10: the phone heap measured after a forced GC (the last card's cost line)   // software GL: no GPU flags
  const CTX_OPTS = { viewport: { width: W, height: H }, deviceScaleFactor: 1, serviceWorkers: 'block', ...(process.env.FILM_MOBILE ? { isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36' } : {}), ...(process.env.FILM_NOREC ? {} : { recordVideo: { dir: path.join(OUT, 'raw'), size: { width: W, height: H } } }) };
  const ctx = await br.newContext(CTX_OPTS);
  // PART 10 (two phones = two devices): every init script given to this context is kept, so newContext() can make a SECOND context with the same options and the same scripts (its own storage: a second device)
  const INITS = [], _ais = ctx.addInitScript.bind(ctx); ctx.addInitScript = (s, a) => { INITS.push([s, a]); return _ais(s, a); };
  async function newContext() { const c = await br.newContext(CTX_OPTS); for (const [s, a] of INITS) await c.addInitScript(s, a); return c; }
  await ctx.addInitScript('window.__FILM_DUR=' + JSON.stringify(DUR || {}) + ';window.__FILM_EST=' + est.toString() + ';');
  // SLOW-MACHINE TIMERS (disclosed on the closing card note + PART 6): the voice's own constructor options silenceMs (8 s: "I didn't hear anything.") and idleStopMs (30 s: "I've stopped listening.") are stretched, because a category selection on this
  //   software-GL machine takes 12-60 s where a device takes ~1-3 s; without it the app speaks its time-out lines in the middle of the app's own computing. Nothing else of the voice is touched.
  await ctx.addInitScript(() => { if (!/\/viewer\/viewer\.html/.test(location.pathname)) return; let nv = null;
    Object.defineProperty(window, 'NLVoice', { configurable: true, get() { return nv; }, set(v) { nv = v; if (v && typeof v.create === 'function' && !v.__filmWrapped) { const c0 = v.create; v.create = function (o) { o = Object.assign({}, o, { silenceMs: 600000, idleStopMs: 600000 }); console.log('§FILM_TIMERS silenceMs=600000 idleStopMs=600000 (stretched for the slow software-GL machine)'); return c0.call(this, o); }; v.__filmWrapped = true; } } }); });
  // THE WORKER RULE is LOGICAL (not a wall-clock limit): no new line of the app may begin while the person is speaking (a page stall delays the walk's own timer as much as the person's, so a clock limit would judge the machine, not the dialogue).
  // PAGE CLOCK: the screencast floods the CDP channel while the page animates, so a node-side Date.now() at receipt of a console line can be seconds late (measured 2026-12-06: a `final` that took 0.1 s showed 6 s). Every console line
  //   therefore carries the page's own Date.now() (same machine clock), and the person's words are scheduled INSIDE the page (window.__filmSay), so every time in the log is when it happened, not when node heard of it.
  await ctx.addInitScript(() => { const o = console.log.bind(console), GAP = 500;
    console.log = (...a) => { const m = a.map(String).join(' '), now = Date.now();
      if (/§NL_VOICE walk ask /.test(m)) window.__lastAsk = now; else if (/§NL_VOICE walk (end|start)/.test(m)) window.__lastAsk = 0; if (/§FILM_TTS end/.test(m)) window.__lastTtsEnd = now; if (/§NL_VOICE say /.test(m)) window.__nSay = (window.__nSay || 0) + 1;
      o('\u0001' + now + '\u0001' + m); };
    let last = Date.now(); setInterval(() => { const n = Date.now(); if (n - last > 400) console.log('§FILM_STALL from=' + last + ' to=' + n + ' ms=' + (n - last)); last = n; }, 50);   // the page's heartbeat: a main-thread stall (software GL paints a panel slowly) is logged with its page-clock span, so the build can cut dead time and say so
    // camera series (the viewer's own camera, sampled by the page): a line whenever it moved by more than 0.02 units; + the on-demand helpers the take calls
    if (/\/viewer\/viewer\.html/.test(location.pathname)) { let lp = null; setInterval(() => { const A = window.APP; if (!A || !A.camera) return; const c = A.camera, t = (A.controls && A.controls.target) || { x: 0, y: 0, z: 0 }, p = [c.position.x, c.position.y, c.position.z, t.x, t.y, t.z, c.fov];
        if (!lp || p.some((v, i) => Math.abs(v - lp[i]) > 0.02)) { lp = p; console.log('§FILM_CAM pos=' + p.slice(0, 3).map(v => v.toFixed(2)) + ' tgt=' + p.slice(3, 6).map(v => v.toFixed(2)) + ' fov=' + p[6].toFixed(1)); } }, 100);
      window.__filmCam = () => { const c = window.APP.camera, t = window.APP.controls.target; return { pos: [c.position.x, c.position.y, c.position.z], tgt: [t.x, t.y, t.z], fov: c.fov }; };
      window.__filmCamStill = (ms, max) => new Promise(res => { const t0 = Date.now(); let last = JSON.stringify(window.__filmCam()), since = Date.now(); const iv = setInterval(() => { const n = JSON.stringify(window.__filmCam()); if (n !== last) { last = n; since = Date.now(); } if (Date.now() - since >= (ms || 800) || Date.now() - t0 > (max || 30000)) { clearInterval(iv); res(Date.now() - since >= (ms || 800)); } }, 50); });
      // is the selected set inside the frame? the app's own selection (APP.findSelection().set) and its own element table (element_transforms via APP.dbQuery + APP.ifc2three, as NF._bboxOfGuids reads it): EVERY selected element's centre and the set's 8 box corners, projected through the live camera
      window.__filmFrame = label => { const A = window.APP, s = A.findSelection && A.findSelection().set; if (!s || !s.size) { console.log('§FILM_FRAME label=' + label + ' set=0 NONE'); return null; }
        const rows = A.dbQuery('SELECT guid, center_x, center_y, center_z, bbox_x, bbox_y, bbox_z FROM element_transforms'); A.camera.updateMatrixWorld(); A.camera.updateProjectionMatrix();
        const V = A.camera.position.constructor, ok = v => Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && v.z >= -1 && v.z <= 1; let n = 0, inC = 0; const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
        for (const r of rows) { if (r[1] == null || !s.has(r[0])) continue; const c = A.ifc2three(r[1], r[2], r[3]), hx = Math.max(r[4] || 0.05, 0.05) / 2, hy = Math.max(r[6] || 0.05, 0.05) / 2, hz = Math.max(r[5] || 0.05, 0.05) / 2; n++;
          if (ok(new V(c.x, c.y, c.z).project(A.camera))) inC++; [[c.x - hx, c.y - hy, c.z - hz], [c.x + hx, c.y + hy, c.z + hz]].forEach(p => p.forEach((v, i) => { mn[i] = Math.min(mn[i], v); mx[i] = Math.max(mx[i], v); })); }
        let inK = 0; const xs = [], ys = []; for (let i = 0; i < 8; i++) { const v = new V(i & 1 ? mx[0] : mn[0], i & 2 ? mx[1] : mn[1], i & 4 ? mx[2] : mn[2]).project(A.camera); xs.push(v.x); ys.push(v.y); if (ok(v)) inK++; }
        const r = { set: s.size, withBox: n, centres_inside: inC, corners_inside: inK, x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] };
        console.log('§FILM_FRAME label=' + label + ' set=' + s.size + ' with_box=' + n + ' centres_inside=' + inC + '/' + n + ' corners_inside=' + inK + '/8 ndc_x=' + r.x.map(v => v.toFixed(2)) + ' ndc_y=' + r.y.map(v => v.toFixed(2)) + ' span=' + Math.max(r.x[1] - r.x[0], r.y[1] - r.y[0]).toFixed(2)); return r; }; }
    window.__filmSay = (word, d, opt) => new Promise(async res => { opt = opt || {}; const sl = ms => new Promise(r => setTimeout(r, ms)), ws = word.split(' '), ask = window.__lastAsk || 0;
      if (ask) { const w = ask + GAP - Date.now(); if (w > 0) await sl(w); } else if (window.__lastTtsEnd) { const w = window.__lastTtsEnd + GAP - Date.now(); if (w > 0) await sl(w); } else await sl(GAP);
      const n0 = window.__nSay || 0; console.log('§FILM_WORKER say ' + JSON.stringify(word) + ' dur=' + d.toFixed(3)); const t0 = Date.now();
      if (opt.interim !== false) for (let k = 1; k < ws.length; k++) { const at = t0 + d * 1000 * (k / ws.length) * 0.9 - Date.now(); if (at > 0) await sl(at); const part = ws.slice(0, k).join(' '); console.log('§FILM_WORKER interim ' + JSON.stringify(part)); window.__stub.cb.interim(part); }
      const rest = t0 + d * 1000 - Date.now(); if (rest > 0) await sl(rest);
      const tCall = Date.now(), talkedOver = (window.__nSay || 0) !== n0; let r; try { r = JSON.stringify(await window.__stub.cb.final(word)); } catch (e) { r = 'threw ' + e.message; } console.log('§FILM_WORKER final ' + JSON.stringify(word) + ' -> ' + r);
      const late = ask ? (tCall - ask) / 1000 : 0, ok = !/muted|refused|empty|threw/.test(r) && !talkedOver; console.log('§FILM_WORKER check ' + JSON.stringify(word) + ' after_ask=' + late.toFixed(3) + 's talked_over=' + talkedOver + ' ' + (ok ? 'OK' : 'BAD')); res({ ok, word }); }); });
  // the viewer's voice seam (documented in probe_find_talk.js; never set in production): a stub engine whose callbacks the take feeds, and a speaker that lasts as long as the audio clip
  await ctx.addInitScript(() => { if (!/\/viewer\/viewer\.html/.test(location.pathname)) return;
    window.__stub = { listening: false, cb: null };
    window.__findTalkTest = {
      say: t => new Promise(res => { const d = (window.__FILM_DUR[t] != null ? window.__FILM_DUR[t] : window.__FILM_EST(t)) * 1000; console.log('§FILM_TTS start ' + JSON.stringify(t) + ' dur=' + (d / 1000).toFixed(3)); setTimeout(() => { console.log('§FILM_TTS end ' + JSON.stringify(t)); res(); }, d); }),
      engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; window.__stub.listening = true; console.log('§FILM_MIC stub listening'); }, stop() { window.__stub.listening = false; console.log('§FILM_MIC stub stopped'); }, setPhrases: async () => {}, level: () => 0.55 + 0.4 * Math.sin(performance.now() / 170) } }; });
  // FILM OVERLAY (not the app): a visible mouse pointer + a click ripple, because a screencast draws neither
  await ctx.addInitScript(() => { window.addEventListener('DOMContentLoaded', () => { const c = document.createElement('div'); c.id = '__cur'; c.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483646;pointer-events:none;display:none';
    c.innerHTML = '<svg style="position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))" width="30" height="40" viewBox="0 0 24 32"><path d="M3 2 L3 24 L8.5 19 L12.5 28.5 L16 27 L12 17.8 L19.5 17.8 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg><div id="__rip" style="position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:5px solid #ff4d6d;opacity:0;box-sizing:border-box"></div>';
    document.body.appendChild(c); const place = (x, y) => { c.style.display = 'block'; c.style.left = x + 'px'; c.style.top = y + 'px'; };
    document.addEventListener('mousemove', e => place(e.clientX, e.clientY), true);
    document.addEventListener('mousedown', e => { place(e.clientX, e.clientY); console.log('§FILM_TAP x=' + e.clientX + ' y=' + e.clientY); const r = document.getElementById('__rip'); r.animate([{ opacity: 1, transform: 'scale(.5)' }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 500, easing: 'ease-out' }); }, true); }); });
  const errs = [];
  const watch = (pg, tag) => { pg.on('console', m => { let t = m.text(), ms = Date.now(); const mm = /^\u0001(\d+)\u0001([\s\S]*)$/.exec(t); if (mm) { ms = +mm[1]; t = mm[2]; } if (/§/.test(t)) lines.push({ ms: ms, text: t, page: tag }); }); pg.on('pageerror', e => errs.push(tag + ': ' + String(e.message))); pg.on('dialog', d => d.dismiss()); };
  async function waitLine(re, from, ms) { const t = Date.now(); for (;;) { for (let i = from; i < lines.length; i++) if (re.test(lines[i].text)) return i; if (Date.now() - t > (ms || 60000)) return -1; await sleep(20); } }
  // the magenta sync marker: the build finds it in the screencast and aligns the page clock to the video clock. pageKey names the page in the log (the viewer = 'v', a popup = 'p').
  async function marker(pg, key) {
    await pg.evaluate(() => { console.log('§FILM_MARK on'); const d = document.createElement('div'); d.id = '__sync'; d.style.cssText = 'position:fixed;inset:0;background:#ff00ff;z-index:2147483647'; document.body.appendChild(d); });
    await sleep(500); await pg.evaluate(() => { console.log('§FILM_MARK off'); document.getElementById('__sync').remove(); }); await sleep(400);
    await pg.evaluate(() => console.log('§FILM_MARK t0')); const i = await waitLine(/§FILM_MARK t0/, Math.max(0, lines.length - 8), 10000), g = n => lines.slice(Math.max(0, i - 8), i + 1).filter(l => l.text === '§FILM_MARK ' + n).pop().ms;
    return { key, on: g('on'), off: g('off'), t0: lines[i].ms }; }
  // the person's pointer (the overlay draws it): travel, then the click
  const cur = { x: 1000, y: 470 };
  async function glide(pg, x, y) { const p = [cur.x, cur.y]; for (let i = 1; i <= 12; i++) { await pg.mouse.move(p[0] + (x - p[0]) * i / 12, p[1] + (y - p[1]) * i / 12); await sleep(22); } cur.x = x; cur.y = y; }
  const centre = (pg, sel) => pg.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
  const rectOf = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }, sel);
  // a point where the element itself is the topmost thing (an element clipped by its panel or covered by another has no usable centre: the scan starts at the centre and walks outwards)
  const hitPoint = (pg, sel) => pg.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); const ok = (x, y) => { const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h)); };
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2; for (let d = 0; d <= Math.max(r.width, r.height); d += 4) for (const [dx, dy] of [[0, 0], [-d, 0], [d, 0], [0, -d / 2], [0, d / 2]]) { const x = cx + dx, y = cy + dy; if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height && x > 0 && x < innerWidth && ok(x, y)) return [x, y, r.x, r.y, r.width, r.height]; } return null; }, sel);
  async function tap(pg, sel, label) { const hp = await hitPoint(pg, sel); const c = hp ? [hp[0], hp[1]] : await centre(pg, sel); if (!hp) S('§FILM_SHOT NO HIT POINT for ' + sel); else S('§FILM_FACT tap_target ' + JSON.stringify({ sel, point: c.map(Math.round), rect: hp.slice(2).map(Math.round) })); S('§FILM_SHOT ' + label); await glide(pg, c[0], c[1]); await sleep(140); await pg.mouse.click(c[0], c[1]); }
  // the person SAYS something (scheduled inside the page, window.__filmSay): GAP after the app's last line (a walk's offer, or the last spoken line), lasts as long as the audio clip with interim words on the way, then the recogniser's own final();
  //   the reply must land inside the walk's pause (PAUSE) after the offer. Returns the log index from which this utterance's consequences start.
  async function say(pg, word) { const j = lines.length, r = await pg.evaluate(([w, d]) => window.__filmSay(w, d), [word, durOf('worker:' + word)]); if (!r.ok) BAD.push(word); return j; }
  const lastTtsEnd = from => { for (let i = lines.length - 1; i >= from; i--) if (/§FILM_TTS end/.test(lines[i].text)) return lines[i].ms; return null; };
  function dump() { const rel = l => 't=' + ((l.ms - T.t0) / 1000).toFixed(3) + ' ' + l.text; try { fs.writeFileSync(path.join(OUT, 'take.log'), lines.map(rel).join('\n') + '\n' + LOG.join('\n') + '\n'); fs.writeFileSync(path.join(OUT, 'take_lines.json'), JSON.stringify(lines.map(l => ({ t: (l.ms - T.t0) / 1000, text: l.text, page: l.page })))); } catch (e) { /* nothing */ } }
  async function finish(extra) {
    const rel = l => 't=' + ((l.ms - T.t0) / 1000).toFixed(3) + ' ' + l.text;
    fs.writeFileSync(path.join(OUT, 'take.log'), lines.map(rel).join('\n') + '\n' + LOG.join('\n') + '\n');
    fs.writeFileSync(path.join(OUT, 'take_lines.json'), JSON.stringify(lines.map(l => ({ t: (l.ms - T.t0) / 1000, text: l.text, page: l.page }))));
    S('§FILM_TAKE worker_checks_bad=' + BAD.length + (BAD.length ? ' ' + JSON.stringify(BAD) + ' -> TAKE REJECTED, run again' : ' OK') + ' pageerrors=' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''), 1);
    fs.writeFileSync(path.join(OUT, 'take.log'), lines.map(rel).join('\n') + '\n' + LOG.join('\n') + '\n');
    const vids = {}; for (const [k, pg] of Object.entries(extra.pages)) vids[k] = await pg.video().path();
    await ctx.close(); await br.close(); srv.close();
    fs.writeFileSync(path.join(OUT, 'video_path.json'), JSON.stringify(vids)); fs.writeFileSync(path.join(OUT, 'segments.json'), JSON.stringify(extra.segments));
    console.log('video ' + JSON.stringify(vids)); if (BAD.length || errs.length) process.exit(3);
  }
  return { dump, OUT, origin, br, ctx, newContext, T, S, lines, LOG, BAD, errs, watch, waitLine, marker, glide, centre, rectOf, tap, say, lastTtsEnd, durOf, finish, sleep };
}
module.exports = { open, sleep, GAP, PAUSE, W, H };
