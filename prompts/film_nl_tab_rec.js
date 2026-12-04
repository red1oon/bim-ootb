#!/usr/bin/env node
// ⚠ DO NOT REMOVE — the take of the NL-tab explainer film (prompts/FILM_NL_TALKBOX.md STORYBOARD v2, owner OK 2026-12-04; PART 1 v3 2026-12-05: every question typed into the ONE view's box #oq). READ THE TAKE LOG AFTER EVERY RUN: exit code is not evidence.
// ONE 1920x1080 stage (prompts/film_nl_tab_stage.html): LEFT the viewer exactly as it ships, RIGHT the NL tab (nl/index.html) that finds it over BroadcastChannel('bim-nl').
// Playwright recordVideo, headless, SOFTWARE GL (SwiftShader) — never a GPU take, never beside a user's live tab. The right pane is driven like a person: real keys with a
// per-key delay, ↓ / Enter, clicks on the real elements (locators), a visible pointer ring (the video has no cursor).
// Every number spoken or captioned is READ from the page during the take and printed as `§FILM_FACT <name> <value>` (spoken forms too: `<name>_spoken`); the TSV
// (prompts/film_narration_nl_tab_en.tsv) is filled from those lines by prompts/film_narration_fill.js — never from the storyboard.
// Timeline lines (seconds from the page = video start): §FILM_BEAT <id> t= · §FILM_VOICE <id> t= (where the voice may start) · §FILM_READY <id> t= (the visual result is on screen)
//   · §FILM_BEAT_END <id> t= · §FILM_CHAPTER <n> t=. Errors: §PAGEERR (uncaught, any frame) · §CONSOLE_ERR (console.error, any frame).
// usage: FILM_OUT=<take dir> [FILM_PORT=8791] node prompts/film_nl_tab_rec.js   (the repo root must be served on FILM_PORT, 127.0.0.1)
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require(path.join(require('os').homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
const OUT = process.env.FILM_OUT || path.join(require('os').homedir(), 'Videos', 'nl_tab_film', 'take1');
const PORT = +(process.env.FILM_PORT || 8791), BASE = 'http://127.0.0.1:' + PORT;
const BEAT_MIN = JSON.parse(fs.readFileSync(path.join(__dirname, 'film_nl_tab_beat_min.json'), 'utf8')).beats;
fs.mkdirSync(OUT, { recursive: true });
const LOG = fs.createWriteStream(path.join(OUT, 'take.log')), CON = fs.createWriteStream(path.join(OUT, 'console.log'));
let T0 = Date.now();
const now = () => (Date.now() - T0) / 1000, ts = () => now().toFixed(3);
const L = s => { console.log(s); LOG.write(s + '\n'); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const facts = {};
const fact = (k, v) => { facts[k] = v; L('§FILM_FACT ' + k + ' ' + v); };

// ── spoken numbers (plain words; ≥ 1,000 rounded to two figures with "about") ──
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function w99(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''); }
function w999(n, inner) { if (n < 100) return w99(n); const h = Math.floor(n / 100), r = n % 100; return (h === 1 && !inner ? 'a hundred' : ONES[h] + ' hundred') + (r ? ' and ' + w99(r) : ''); }
function words(n) {
  n = Math.round(n); if (n < 1000) return w999(n);
  const k = Math.floor(n / 1000), r = n % 1000; return (k === 1 ? 'a thousand' : w999(k) + ' thousand') + (r ? (r < 100 ? ' and ' + w99(r) : ' ' + w999(r, true)) : '');
}
function spoken(n) { if (n < 1000) return words(n); const p = Math.pow(10, String(Math.round(n)).length - 2), r = Math.round(n / p) * p; return (r === n ? '' : 'about ') + words(r); }
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const num = s => { const m = /([\d][\d,]*(?:\.\d+)?)/.exec(String(s)); return m ? +m[1].replace(/,/g, '') : NaN; };
const spokenFact = (k, n) => { fact(k + '_spoken', spoken(n)); fact(k + '_Spoken', cap(spoken(n))); };

(async () => {
  L('§FILM_TAKE start ' + new Date().toISOString() + ' out=' + OUT + ' base=' + BASE);
  // Software GL = SwiftShader on ANGLE's Vulkan backend (headless shell default with --enable-unsafe-swiftshader). Measured 2026-12-04 on this machine:
  // with --use-gl=angle --use-angle=swiftshader the compositor delivered ~0.25 frame/s (screenshots 1 per 4 s; recordVideo froze up to 11 s at a time,
  // proved by the in-frame clock); --disable-gpu-compositing gave frames but a 45 s wait per focus view; the Vulkan SwiftShader default: 16 frames/s screencast.
  const br = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  L('§FILM_GL headless chromium ' + br.version() + ' (the WebGL renderer is logged once the page is up)');
  const ctx = await br.newContext({ viewport: { width: 1920, height: 1080 }, colorScheme: 'dark', serviceWorkers: 'block', recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } } });
  const pg = await ctx.newPage(); T0 = Date.now(); pg.setDefaultTimeout(180000); L('§FILM_T0 page created (video t=0) ' + new Date(T0).toISOString());
  let pageErr = 0, conErr = 0; const watchers = [];
  pg.on('console', m => { const t = m.text(), line = '[' + ts() + '] ' + m.type() + ' ' + t; CON.write(line + '\n');
    if (m.type() === 'error') { conErr++; const lo = m.location() || {}; L('§CONSOLE_ERR t=' + ts() + ' ' + t.slice(0, 200) + (lo.url ? ' url=' + lo.url : '')); }
    watchers.slice().forEach(w => { if (w.re.test(t)) { w.hit(t); watchers.splice(watchers.indexOf(w), 1); } }); });
  pg.on('pageerror', e => { pageErr++; L('§PAGEERR t=' + ts() + ' ' + String(e && e.message || e).slice(0, 300)); });
  const waitConsole = (re, ms) => new Promise((res, rej) => { const w = { re, hit: res }; watchers.push(w); setTimeout(() => { const i = watchers.indexOf(w); if (i >= 0) { watchers.splice(i, 1); rej(new Error('timeout waiting for ' + re)); } }, Math.max(ms || 0, 240000)); });
  const settled = async () => { await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))); };

  await pg.goto(BASE + '/prompts/film_nl_tab_stage.html?db=' + encodeURIComponent('../buildings/HHS_Office_Federated_extracted.db') + '&bld=HHS_Office_Federated&nlz=' + (process.env.FILM_NLZ || '0.75'));
  const V = pg.frameLocator('#viewer'), N = pg.frameLocator('#nl');
  await pg.waitForFunction(() => { const w = document.getElementById('viewer').contentWindow, A = w && w.APP; return !!(A && A.db && A.activeBuilding && A.buildingsRendered && A.buildingsRendered.has(A.activeBuilding) && !A.streaming); }, null, { timeout: 600000, polling: 500 });
  L('§FILM_VIEWER_LOADED t=' + ts());
  const vf = pg.frames().find(f => /viewer\/viewer\.html/.test(f.url()));
  fact('webgl_renderer', JSON.stringify(await vf.evaluate(() => { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); const e = g && g.getExtension('WEBGL_debug_renderer_info'); return g ? (e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)) : 'none'; })));
  // the page clock ↔ the take clock (the stage draws floor(performance.now()/40) into every frame; see film_nl_tab_stage.html)
  { let best = null; for (let k = 0; k < 7; k++) { const a = now(), p = await pg.evaluate(() => performance.now()), b = now(); if (!best || b - a < best.rt) best = { rt: b - a, t: (a + b) / 2, p }; }
    L('§FILM_CLOCK node_t=' + best.t.toFixed(4) + ' page_ms=' + best.p.toFixed(1) + ' roundtrip_ms=' + (best.rt * 1000).toFixed(1)); }
  // warm-up (off camera): load the viewer's on-demand Find module once, so the first answer from the NL tab does not wait for the code to arrive
  await vf.evaluate(() => (window.APP.loadNavigate ? window.APP.loadNavigate() : null)); L('§FILM_WARMUP loadNavigate done t=' + ts());
  fact('viewer_building', await vf.evaluate(() => window.APP.activeBuilding));
  await sleep(4000); await settled();

  // ── the person: a pointer ring moved to the element, then a real click ──
  async function pointAt(loc) { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(); if (!b) throw new Error('no box for click');
    await pg.evaluate(([x, y]) => window.stagePtr(x, y), [b.x + b.width / 2, b.y + b.height / 2]); await sleep(650); return b; }
  async function click(loc, label) { await pointAt(loc); await pg.evaluate(() => window.stagePtrDown(1)); await loc.click(); L('§FILM_CLICK ' + label + ' t=' + ts()); await sleep(140); await pg.evaluate(() => window.stagePtrDown(0)); }
  // v3 (FILM_NL_TALKBOX §PART 1 v3): EVERY question goes into the ONE box (#oq); the tree around it is #osvg; the answer line is #oneAns; refusal chips are #oneChips.
  const OQ = N.locator('#oq');
  // a person clicks the part of the input they can see: with an empty tree the box is laid out against the top of the pane and its upper edge sits under the header (§FILM_FACT one_box_clipped_*)
  async function clickInput() { await centreBox('before-typing'); const f = await nlEval(() => { const i = document.getElementById('oq').getBoundingClientRect(), h = document.querySelector('header').getBoundingClientRect();
      const y = Math.max(i.top + i.height / 2, h.bottom + 4); return { frac: (y - i.top) / i.height, hid: Math.max(0, h.bottom - i.top) }; });
    if (f.frac > 0.95) throw new Error('the input is under the header: nothing of it can be clicked (hidden ' + f.hid.toFixed(1) + ' px)'); const b = await OQ.boundingBox(); if (!b) throw new Error('no box for the input');
    const x = b.x + b.width / 2, y = b.y + Math.min(0.95, f.frac) * b.height; await pg.evaluate(([x, y]) => window.stagePtr(x, y), [x, y]); await sleep(650); await pg.evaluate(() => window.stagePtrDown(1)); await pg.mouse.click(x, y); L('§FILM_CLICK the ONE box (visible part from ' + (100 * f.frac).toFixed(0) + '% of its height; hidden under the header ' + f.hid.toFixed(1) + ' px) t=' + ts()); await sleep(140); await pg.evaluate(() => window.stagePtrDown(0)); }
  async function typeQ(text) { await clickInput(); await OQ.press('Control+A'); await OQ.press('Backspace'); await OQ.pressSequentially(text, { delay: 110 }); L('§FILM_TYPED "' + text + '" t=' + ts()); }
  async function key(k, label) { await OQ.press(k); L('§FILM_KEY ' + (label || k) + ' t=' + ts()); await sleep(380); }
  const nlEval = fn => N.locator('body').evaluate(fn);
  // the ONE view's state, read from the DOM (never from the storyboard): candidates, selection, offshoots, glow, overlaps (8 px = the halo/stroke allowance, as nl/tests/probe_nl_page.js), what is out of the pane
  const oneState = () => nlEval(() => {
    const wrap = document.getElementById('oneWrap').getBoundingClientRect(), bxr = document.getElementById('oneBox').getBoundingClientRect(), cx = bxr.left + bxr.width / 2;
    const gs = [...document.querySelectorAll('#osvg g.node')].map(g => { const r = g.getBoundingClientRect(), c = g.getAttribute('class') || '', rb = g.querySelector('rect.box'), lab = (g.querySelector('text.lab') || {}).textContent || '', fill = [...g.querySelectorAll('rect')].filter(x => !x.classList.contains('box') && !x.classList.contains('halo')).map(x => x.getAttribute('fill') || '')[0] || '';
      return { x: r.left, y: r.top, w: r.width, h: r.height, c, lab, sub: (g.querySelector('text.sub') || {}).textContent || '', title: (g.querySelector('title') || {}).textContent || '', side: r.left + r.width / 2 > cx ? 'right' : 'left', fill,
        inview: r.left >= wrap.left && r.right <= wrap.right && r.top >= wrap.top && r.bottom <= wrap.bottom, stroke: rb ? getComputedStyle(rb).stroke : '', sw: rb ? getComputedStyle(rb).strokeWidth : '' }; });
    const hit = (a, b) => a.x < b.x + b.w - 8 && b.x < a.x + a.w - 8 && a.y < b.y + b.h - 8 && b.y < a.y + a.h - 8, B = { x: bxr.left, y: bxr.top, w: bxr.width, h: bxr.height };
    let ov = 0, ovBox = 0; for (let i = 0; i < gs.length; i++) { if (hit(gs[i], B)) ovBox++; for (let j = i + 1; j < gs.length; j++) if (hit(gs[i], gs[j])) ov++; }
    const has = (g, k) => new RegExp('(^| )' + k + '( |$)').test(g.c), key = g => has(g, 'cand') || has(g, 'sel') || has(g, 'off') || has(g, 'offact') || has(g, 'act') || has(g, 'here');
    const boxIn = bxr.left >= wrap.left && bxr.right <= wrap.right && bxr.top >= wrap.top && bxr.bottom <= wrap.bottom;
    const hdr = document.querySelector('header').getBoundingClientRect();
    return { boxTop: Math.round(bxr.top), wrapTop: Math.round(wrap.top), hdrBottom: Math.round(hdr.bottom), n: gs.length, cands: gs.filter(g => has(g, 'cand')), sel: gs.filter(g => has(g, 'sel')), off: gs.filter(g => has(g, 'off')), glow: gs.filter(g => has(g, 'glow')), here: gs.filter(g => has(g, 'here')), acts: gs.filter(g => has(g, 'act')),
      overlaps: ov + ovBox, offscreen: gs.filter(g => key(g) && !g.inview).length + (boxIn ? 0 : 1), keyN: gs.filter(key).length, wrapW: Math.round(wrap.width), wrapH: Math.round(wrap.height), all: gs.map(g => g.lab), ans: (document.getElementById('oneAns').textContent || ''), ansCls: document.getElementById('oneAns').className }; });
  let ovMax = 0;
  async function oneFacts(tag) { const s = await oneState(); ovMax = Math.max(ovMax, s.overlaps);
    fact('one_cands_' + tag, s.cands.length); fact('one_cands_' + tag + '_titles', JSON.stringify(s.cands.map(g => g.title.slice(0, 48))));
    fact('one_overlaps_' + tag, s.overlaps); fact('one_box_clipped_' + tag, (s.boxTop < s.wrapTop) + ' (box top ' + s.boxTop + ', pane top ' + s.wrapTop + ', header bottom ' + s.hdrBottom + ')'); fact('one_offscreen_' + tag, s.offscreen + ' of ' + s.keyN + ' (pane ' + s.wrapW + 'x' + s.wrapH + ')');
    if (s.overlaps > 0) throw new Error('overlap in the ONE view after "' + tag + '": ' + s.overlaps);
    if (s.boxTop < s.wrapTop) throw new Error('the ONE box is under the header after "' + tag + '" (box top ' + s.boxTop + ' < pane top ' + s.wrapTop + ')'); return s; }   // bim-ootb #3716: the box stays in the pane in every state
  async function waitOne(pred, ms, what) { const t1 = Date.now(); let s; while (Date.now() - t1 < (ms || 30000)) { s = await oneState(); if (pred(s)) return s; await sleep(150); } throw new Error('timeout waiting for ' + what + ' (cands=' + (s && s.cands.length) + ' off=' + (s && s.off.length) + ')'); }
  // the person scrolls the pane so the box is in the middle of it (the tree is wider than the pane in some states)
  async function centreBox(tag) { const r = await nlEval(() => { const w = document.getElementById('oneWrap'), b = document.getElementById('oneBox'), wr = w.getBoundingClientRect(), br = b.getBoundingClientRect();
      w.scrollLeft += (br.left + br.width / 2) - (wr.left + wr.width / 2); w.scrollTop += (br.top + br.height / 2) - (wr.top + wr.height / 2); return [Math.round(w.scrollLeft), Math.round(w.scrollTop)]; }); L('§FILM_SCROLL ' + tag + ' ' + JSON.stringify(r)); await sleep(250); }
  // ↓ until the selected match IS the wanted one (a person presses ↓ and watches the sky outline move)
  async function arrowTo(re, what) { let s = await oneState(); const max = s.cands.length + 2;
    for (let k = 0; k < max; k++) { await key('ArrowDown', '↓'); s = await oneState(); if (s.sel.length === 1 && re.test(s.sel[0].title)) { fact('one_sel_' + what.replace(/\W+/g, '_'), JSON.stringify(s.sel[0].title.slice(0, 60))); return s; } }
    throw new Error('↓ never reached ' + what + '; cands=' + JSON.stringify(s.cands.map(g => g.title.slice(0, 40)))); }
  const lastTurn = () => nlEval(() => { const t = [...document.querySelectorAll('#log .turn')].pop(); return t ? { cls: t.className, q: (t.querySelector('.q') || {}).textContent || '', a: (t.querySelector('.a') || {}).textContent || '', chips: [...document.querySelectorAll('#oneChips .chip')].map(c => c.textContent) } : null; });
  const turnCount = () => nlEval(() => document.querySelectorAll('#log .turn').length);
  async function waitTurn(n0, ms) { const t1 = Date.now(); while (Date.now() - t1 < Math.max(ms || 0, 240000)) { if (await turnCount() > n0) return lastTurn(); await sleep(150); } throw new Error('no new turn'); }

  // ── a beat: logged start, the actions (mark() = where an `_m` row's voice starts), READY, then held so the cut has room for every voice of the beat.
  //    TSV row ids: <beat> = voice at the start (+0.3 s) · <beat>_m = at the mark · <beat>_r = at READY (the result on screen); each starts after the one before it ends (+0.3 s).
  let curBeat = null, curMark = null;
  const mark = () => { curMark = now(); L('§FILM_MARK ' + curBeat + ' t=' + curMark.toFixed(3)); };
  async function beat(id, act) {
    const t0 = now(); curBeat = id; curMark = null; L('§FILM_BEAT ' + id + ' t=' + t0.toFixed(3));
    await act(); await settled(); const tr = now(); L('§FILM_READY ' + id + ' t=' + tr.toFixed(3));
    let end = t0, need = tr + 2.0;
    for (const [suf, at] of [['', t0 + 0.3], ['_m', curMark], ['_r', tr]]) {
      const d = BEAT_MIN[id + suf]; if (d == null) continue; if (at == null) throw new Error('beat ' + id + ' has a ' + suf + ' row but no anchor');
      const st = Math.max(at, end + 0.3); end = st + d; need = Math.max(need, end + 1.6);
    }
    const w = need - now(); if (w > 0) await sleep(w * 1000);
    L('§FILM_BEAT_END ' + id + ' t=' + ts());
  }
  // ── between beats (cut out of the film): the person clicks the empty sky in the viewer = the viewer's own deselect (picking.js -> clearFocusElement).
  //    Software GL renders the focus view at about one frame a second; the clear lets the next typing record at full rate. Then wait for smooth frames again.
  async function frameGap(ms) { return pg.evaluate(ms => new Promise(res => { let mx = 0, last = performance.now(); const t0 = last; const f = () => { const t = performance.now(); mx = Math.max(mx, t - last); last = t; if (t - t0 < ms) requestAnimationFrame(f); else res(mx); }; requestAnimationFrame(f); }), ms); }
  async function smooth(label) { const t1 = Date.now(); let g = 1e9; while (Date.now() - t1 < 60000) { g = await frameGap(700); if (g < 120) break; } L('§FILM_SMOOTH ' + label + ' maxgap_ms=' + Math.round(g) + ' waited_s=' + ((Date.now() - t1) / 1000).toFixed(1)); }
  async function clearViewer() {
    const vb = await pg.locator('#viewer').boundingBox(); const x = vb.x + 70, y = vb.y + 90;
    await pg.evaluate(([x, y]) => window.stagePtr(x, y), [x, y]); await sleep(500); await pg.mouse.click(x, y); L('§FILM_CLEAR viewer deselect (click on the empty sky) t=' + ts());
    await smooth('after-clear');
  }
  const chapter = n => L('§FILM_CHAPTER ' + n + ' t=' + ts());

  { const a = now(); await pg.evaluate(() => window.stageSync(1)); L('§FILM_SYNC on t=' + a.toFixed(3) + ' painted_t=' + ts()); await sleep(1200); await pg.evaluate(() => window.stageSync(0)); L('§FILM_SYNC off t=' + ts()); await sleep(1500); }
  await smooth('before-b0');
  // ═══ 0 · BEFORE: the viewer alone, its pill strip open, then its Help list (every feature) ═══
  await beat('b0_before', async () => {
    await click(V.locator('#mobile-trigger'), 'viewer ⋯ (the pill strip)'); await sleep(1600);
    const icons = await vf.evaluate(() => [...document.getElementById('mobile-pill').children].filter(b => b.getBoundingClientRect().width > 0).length);
    fact('pill_icons', icons);
    await click(V.locator('#pill-help'), 'viewer Help'); await sleep(2200);
    const rows = await vf.evaluate(() => document.querySelectorAll('.cmd-row').length);
    fact('help_rows', rows); spokenFact('help_rows', rows);
    fact('viewer_banner', JSON.stringify(await vf.evaluate(() => { const e = [...document.querySelectorAll('div,span')].find(x => /^DONE — /.test(x.textContent || '') && x.children.length === 0); return e ? e.textContent : ''; })));
  });
  // ═══ 0 · AFTER: the NL tab opens beside it and says which building it found ═══
  await beat('b0_after', async () => {
    await click(V.locator('#cmd-close'), 'viewer Help ×'); await sleep(500);
    L('§FILM_HELP_CLOSED ' + !(await vf.evaluate(() => [...document.querySelectorAll('.cmd-row')].some(r => r.offsetParent))));
    await click(V.locator('#mobile-trigger'), 'viewer ⋯ (close the strip)'); await sleep(700);
    await pg.evaluate(() => window.stagePtrHide());
    mark(); await pg.evaluate(() => window.stageTwo()); L('§FILM_NL_OPEN t=' + ts());
    await N.locator('#status.linked').waitFor({ timeout: 90000 });
    const st = await N.locator('#status').textContent(); fact('nl_status', JSON.stringify(st));
    fact('nl_building', (/: (.+?) · /.exec(st) || [])[1]); const n = num(st.split('·').pop()); fact('nl_elements', n); spokenFact('nl_elements', n);
  });

  // ═══ 1 · JUST START TYPING ═══  (v3: into the ONE box; the door branches unfold around it)
  chapter(1);
  await OQ.waitFor({ state: 'visible', timeout: 90000 }); await waitOne(s => s.n > 0, 90000, 'the ONE tree');
  await beat('b1_type', async () => {
    fact('nl_features', num(await nlEval(() => { const g = [...document.querySelectorAll('#osvg g.node')].find(x => ((x.querySelector('text.lab') || {}).textContent) === 'Do'); return g ? (g.querySelector('text.sub') || {}).textContent : ''; })));
    await sleep(1500); await typeQ('do'); await waitOne(s => s.cands.length > 0, 30000, 'candidates for do'); await sleep(500); await centreBox('do'); const s = await oneFacts('do');
    fact('do_rows', JSON.stringify(s.cands.map(g => g.title.slice(0, 48) + ' [' + g.side + ']'))); });
  await beat('b1_pick', async () => {
    // the ONE view has no "show doors" among the matches of `do`: it grows off the answer to "how many doors" (the offshoot that acts) — so ↓ to the count, Enter, then the offshoot
    await arrowTo(/^Ask: how many doors —/, 'how many doors');
    const n0 = await turnCount(); await key('Enter', 'Enter (how many doors)'); const t = await waitTurn(n0); mark(); fact('doors_count_answer', JSON.stringify(t.a)); const n = num(t.a); fact('doors_n', n); spokenFact('doors', n);
    const s = await waitOne(s => s.off.some(g => /show doors/.test(g.title)), 30000, 'offshoot show doors'); fact('doors_offshoots', JSON.stringify(s.off.map(g => g.title))); await sleep(500); await centreBox('doors-answer'); await oneFacts('doors_answer'); await sleep(900);
    const sel = waitConsole(/§NL_PORT select n=\d+/, 90000), n1 = await turnCount();
    await click(N.locator('#osvg g.node.offact').filter({ hasText: 'show doors' }), 'offshoot "show doors"'); const t2 = await waitTurn(n1); fact('doors_answer', JSON.stringify(t2.a)); fact('doors_show_n', num(t2.a));
    const sl = await sel; fact('doors_lit', num(sl.split('select n=')[1])); L('§FILM_VIEWER ' + sl.slice(0, 160)); await sleep(800);
  });

  await clearViewer();
  // ═══ 2 · THE COLOUR TELLS YOU ═══
  chapter(2);
  await beat('b2_type', async () => {
    await typeQ('win'); await waitOne(s => s.cands.length > 0, 30000, 'candidates for win'); await sleep(500); await centreBox('win'); const s = await oneFacts('win');
    const isAct = g => /(^| )act( |$)/.test(g.c);
    fact('win_rows', JSON.stringify(s.cands.map(g => g.title.slice(0, 48) + ' [' + g.side + ']' + (isAct(g) ? ' [action]' : ' [' + g.fill + ']'))));
    const red = s.cands.find(g => /how many windows/.test(g.title)), act = s.cands.find(g => /4D Window/.test(g.title));
    if (!red) throw new Error('the red "how many windows" is not among the matches'); if (!act) throw new Error('the action 4D Window is not among the matches');
    fact('windows_band', JSON.stringify(red.fill)); fact('win_red_side', red.side); fact('win_red_parent_not_here', s.all.includes('Not here')); fact('win_action_side', act.side); fact('win_action_stroke', JSON.stringify({ stroke: act.stroke, width: act.sw }));
  });
  await beat('b2_pick', async () => {
    await arrowTo(/how many windows/, 'how many windows');
    const n0 = await turnCount(); await key('Enter', 'Enter (how many windows)'); const t = await waitTurn(n0);
    fact('windows_answer', JSON.stringify(t.a)); const n = /^No results|→ 0\b/.test(t.a) ? 0 : num(t.a); fact('windows_n', n);
    fact('windows_spoken', n === 0 ? 'no windows' : spoken(n) + ' windows');
    fact('legend', JSON.stringify((await N.locator('.legend').count()) ? await N.locator('.legend').first().textContent() : 'none'));
    await sleep(600); await oneFacts('win_answer');
  });

  // ═══ 3 · A CONVERSATION ═══
  chapter(3);
  async function askTyped(text, tag, selects) {
    await typeQ(text); await sleep(300); const n0 = await turnCount(), sel = selects ? waitConsole(/§NL_PORT select n=\d+/, 90000) : null;
    await key('Enter', 'Enter'); const t = await waitTurn(n0); mark(); fact(tag + '_answer', JSON.stringify(t.a));
    if (sel) { const s = await sel; fact(tag + '_lit', num(s.split('select n=')[1])); L('§FILM_VIEWER ' + s.slice(0, 160)); await sleep(800); }
    await sleep(500); await centreBox(tag); const st = await oneFacts(tag + '_ans'); fact(tag + '_here', JSON.stringify(st.here.map(g => g.title.slice(0, 60))));   // where the tree stands after the answer
    return t;
  }
  await beat('b3_q1', async () => { await sleep(900); const t = await askTyped('show doors on level 2', 'l2', true); const n = num(t.a); fact('l2_doors', n); spokenFact('l2', n); });
  await clearViewer();
  await beat('b3_q2', async () => { await sleep(1200); const t = await askTyped('and on level 3?', 'l3', true); const n = num(t.a); fact('l3_doors', n); spokenFact('l3', n); fact('l3_followup', /follow-up of/.test(t.a)); });
  await clearViewer();
  await beat('b3_q3', async () => { await sleep(900); const t = await askTyped('what about level 1', 'l1', true); const n = num(t.a); fact('l1_doors', n); spokenFact('l1', n); fact('l1_followup', /follow-up of/.test(t.a)); });

  await clearViewer();
  // ═══ 4 · WHEN IT DOES NOT KNOW ═══
  chapter(4);
  await beat('b4_ask', async () => { await sleep(700); const t = await askTyped('which walls are next to the stairs', 'refuse', false); fact('refuse_kind', /refusal/.test(t.cls) ? 'refusal' : t.cls); fact('refuse_ans_class', (await oneState()).ansCls); fact('refuse_alts', JSON.stringify(t.chips)); if (!t.chips.length) throw new Error('the refusal offered no chips'); });
  await beat('b4_chip', async () => {
    const n0 = await turnCount(); await click(N.locator('#oneChips .chip', { hasText: 'compare walls vs stairs' }), 'chip "compare walls vs stairs"');
    const t = await waitTurn(n0); fact('compare_answer', JSON.stringify(t.a));
    const w = /wall ([\d,]+)/.exec(t.a), s = /stair ([\d,]+)/.exec(t.a); const wn = num(w && w[1]), sn = num(s && s[1]);
    fact('walls_n', wn); spokenFact('walls', wn); fact('stairs_n', sn); spokenFact('stairs', sn);
  });

  // ═══ 5 · IT WORKS THINGS OUT ═══
  chapter(5);
  await beat('b5_slabs', async () => {
    fact('heads_up', JSON.stringify(await nlEval(() => [...document.querySelectorAll('#l1 .heads div')].map(d => d.textContent))));
    await sleep(900); const t = await askTyped('what is the volume of the slabs', 'slab', false);
    const m = num(t.a); fact('slab_m3', m); spokenFact('slab', m); const c = /\((\d[\d,]*) closed meshes\)/.exec(t.a); const cn = num(c && c[1]); fact('slab_closed', cn); spokenFact('slab_closed', cn);
    fact('slab_derived', /derived from geometry/.test(t.a));
  });
  await beat('b5_cols', async () => {
    const t = await askTyped('what is the volume of the columns', 'col', false); fact('col_kind', /refusal/.test(t.cls) ? 'refusal' : t.cls);
    const m = /(\d[\d,]*) of (\d[\d,]*) meshes are not closed/.exec(t.a); const a = num(m && m[1]), b = num(m && m[2]);
    fact('col_open', a); spokenFact('col_open', a); fact('col_total', b); spokenFact('col_total', b);
  });

  // ═══ 6 · ONE TREE, TWO WAYS IN (v3: all in the ONE view) ═══
  chapter(6);
  const FEATURE = process.env.FILM_FEATURE || 'Night';
  await beat('b6_map', async () => {
    await sleep(1500); await typeQ('sla'); await waitOne(s => s.cands.length > 0, 30000, 'candidates for sla'); await sleep(600); await centreBox('sla'); const s = await oneFacts('sla');
    fact('one_cands', s.cands.length); fact('one_cands_titles', JSON.stringify(s.cands.map(g => g.title.slice(0, 48) + ' [' + g.side + ']'))); fact('one_cands_amber', JSON.stringify([...new Set(s.cands.map(g => g.stroke))]));
    if (!s.cands.length) throw new Error('typing sla marked no node');
    await arrowTo(/^Ask: how many slabs —/, 'how many slabs');
    const n0 = await turnCount(); await key('Enter', 'Enter (how many slabs)'); const t = await waitTurn(n0); mark(); fact('one_q', JSON.stringify('how many slabs')); fact('one_answer', JSON.stringify(t.a)); fact('one_answer_n', num(t.a));
    const a = await waitOne(s => s.off.length > 0 && s.here.length > 0, 30000, 'offshoots of the answer'); await sleep(900); await centreBox('slabs-answer'); const a2 = await oneFacts('slabs_answer');
    fact('one_here', JSON.stringify(a2.here.map(g => g.title.slice(0, 60)))); fact('one_offshoots', a2.off.length); fact('one_offshoots_titles', JSON.stringify(a2.off.map(g => g.title.slice(0, 60) + ' [' + g.side + ']')));
    const acting = a2.off.filter(g => /(^| )offact( |$)/.test(g.c)); fact('one_offshoots_acting', acting.length); if (!acting.length) throw new Error('no acting offshoot (show slabs) grew off the answer');
    // hover the acting offshoot: Slab and its path light up ("what this touches", G17 (1d))
    const off = N.locator('#osvg g.node.offact').first(); const b = await pointAt(off); await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2); L('§FILM_HOVER offshoot "' + acting[0].title.slice(0, 60) + '" t=' + ts());
    const g = await waitOne(s => s.glow.length > 0, 20000, 'the glow on hover'); await sleep(1200); const g2 = await oneFacts('slabs_hover');
    fact('one_glow', g2.glow.length); fact('one_glow_labels', JSON.stringify(g2.glow.map(x => x.title.slice(0, 70)))); if (!g2.glow.length) throw new Error('hover lit nothing');
    await pg.mouse.move(b.x - 30, b.y - 30); await pg.evaluate(() => window.stagePtrHide()); await sleep(500); const g3 = await oneState(); fact('one_glow_cleared', g3.glow.length === 0);
  });
  await clearViewer();
  await beat('b6_run', async () => {
    await sleep(1800); await typeQ('night'); await waitOne(s => s.cands.length > 0, 30000, 'candidates for night'); await sleep(500); await centreBox('night'); const s = await oneFacts('night');
    const act = s.cands.find(g => /^Do: Night/.test(g.title)); if (!act) throw new Error('the Night action is not among the matches: ' + JSON.stringify(s.cands.map(g => g.title.slice(0, 30))));
    const sw = parseFloat(act.sw); fact('one_action_stroke', JSON.stringify({ t: act.lab, stroke: act.stroke, width: act.sw, side: act.side, outlined: !!act.stroke && act.stroke !== 'none' && sw >= 2 }));
    if (!act.stroke || act.stroke === 'none' || !(sw >= 2)) throw new Error('the action node has no outline'); if (act.side !== 'right') throw new Error('the action is not on the right half');
    await arrowTo(/^Do: Night/, 'Night');
    const run = waitConsole(/§NL_PORT run "/, 60000); fact('night_before', await vf.evaluate(() => !!window.APP._nightMode));
    mark(); await key('Enter', 'Enter (Night)');
    const r = await run; fact('run_feature', JSON.stringify(r.replace(/^.*§NL_PORT run /, ''))); await sleep(1500); await settled();
    fact('night_after', await vf.evaluate(() => !!window.APP._nightMode));
  });
  await beat('b6_health', async () => {
    { const n0 = await turnCount(); await typeQ('model health'); await waitOne(s => s.cands.length > 0, 30000, 'candidates for model health'); await oneFacts('health_typed'); await key('Enter', 'Enter (model health = a branch name, G17 (3))'); const t = await waitTurn(n0); fact('health_turn', JSON.stringify(t.cls + ' | ' + t.a)); if (!/branch/.test(t.cls)) throw new Error('model health was not answered as a branch: ' + t.cls); }
    await N.locator('#osvg g.node', { hasText: 'No storey' }).waitFor({ timeout: 60000 }); await sleep(600); await centreBox('health'); await oneFacts('health');
    const nodes = await nlEval(() => [...document.querySelectorAll('#osvg g.node')].map(g => [...g.querySelectorAll('text')].map(t => t.textContent).join(' | ')).filter(s => /^(No |Storeys without|Take-off)/.test(s)));
    fact('health_nodes', JSON.stringify(nodes));
    const get = re => (nodes.find(s => re.test(s)) || '');
    const s = get(/^No storey/), m = get(/^No material/), g = get(/^No geometry/);
    const sn = num(s.split('|')[1]), mn = num(m.split('|')[1]), gn = num(g.split('|')[1]);
    fact('health_storey', sn); spokenFact('storey', sn); fact('health_storey_pct', num((/\((\d+)%\)/.exec(s) || [])[1]));
    fact('health_mat', mn); spokenFact('mat', mn); fact('health_mat_pct', num((/\((\d+)%\)/.exec(m) || [])[1]));
    fact('health_geo', gn); spokenFact('geo', gn);
    fact('one_overlaps', ovMax); if (ovMax > 0) throw new Error('overlaps in the ONE view: ' + ovMax);
  });

  // between beats (cut out of the film): Night off again, typed in the same box
  { await typeQ('night'); await waitOne(s => s.cands.some(g => /^Do: Night/.test(g.title)), 30000, 'Night again'); await arrowTo(/^Do: Night/, 'Night (off)'); const r2 = waitConsole(/§NL_PORT run "/, 60000); await key('Enter', 'Enter (Night off; between beats)');
    await r2; await sleep(1500); fact('night_off_before_ch7', !(await vf.evaluate(() => !!window.APP._nightMode))); await smooth('after-night-off'); }
  // ═══ 7 · BY ITS ID ═══
  chapter(7);
  await beat('b7_id', async () => {
    await sleep(900);
    const t = await askTyped('#07Ny9J', 'guid', true); const n = num(t.a); fact('guid_hits', n); spokenFact('guid', n);
  });

  // ═══ 8 · NOT BUILT YET = a card (assembly) · 9 · the promise over the two tabs ═══
  chapter(8);
  await clearViewer();
  await beat('b9_promise', async () => { await pg.evaluate(() => window.stagePtrHide()); await sleep(500); });
  chapter(9);
  await sleep(1500);

  { await sleep(500); const a = now(); await pg.evaluate(() => window.stageSync(1)); L('§FILM_SYNC2 on t=' + a.toFixed(3) + ' painted_t=' + ts()); await sleep(1200); await pg.evaluate(() => window.stageSync(0)); L('§FILM_SYNC2 off t=' + ts()); await sleep(800); }
  L('§FILM_SUMMARY pageerr=' + pageErr + ' console_err=' + conErr + ' facts=' + Object.keys(facts).length + ' end_t=' + ts());
  const vid = pg.video(); await ctx.close(); const vp = await vid.path(); const raw = path.join(OUT, 'raw.webm'); fs.renameSync(vp, raw);
  L('§FILM_RAW ' + raw + ' bytes=' + fs.statSync(raw).size);
  await br.close(); LOG.end(); CON.end();
})().catch(e => { L('§FILM_FAIL ' + (e && e.stack || e)); process.exitCode = 1; setTimeout(() => process.exit(1), 500); });
