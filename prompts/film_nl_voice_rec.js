#!/usr/bin/env node
// ⚠ DO NOT REMOVE — the take of "NL Tab — Part 2: Voice Control BIM-ERP" (prompts/FILM_NL_TALKBOX.md PART 2, OK'd storyboard v1). READ THE TAKE LOG AFTER EVERY RUN: exit code is not evidence.
// Adapted from prompts/film_nl_tab_rec.js (Part 1): the same ONE 1920x1080 stage (prompts/film_nl_tab_stage.html: LEFT the app, RIGHT the NL tab in the ONE view), headless SOFTWARE GL, Playwright recordVideo,
// the content clock, §FILM_* lines. What is new: NOTHING IS TYPED. Every command is a WAV (the USER's third voice, prompts/film_nl_voice_wavs.py) played into the page's fake microphone
// (prompts/film_nl_voice_mic.js); the page's OWN offline recogniser (Vosk, the per-turn list as grammar) hears it and acts. For every command the take logs
//   §FILM_VOICE <id> heard="…" snapped="…" expected="…" acted="…"  (heard/snapped = the page's own `§NL_VOICE snap` line; acted = the page's answer / the app's `run` line)
// and FAILS when the snapped term is not the expected one (a command that is not recognised is a FAIL, never faked by typing).
// Timeline lines as Part 1 (§FILM_BEAT/READY/MARK/BEAT_END/CHAPTER) + §FILM_USER <beat> <id> t=<play start, take clock> end=<audible end> (the assembler mixes the SAME wav at that moment).
// PRODUCT BUGS: this recorder never patches nl/, viewer/ or erp/. A product failure is logged as `§FILM_BUG <name> …`; unless FILM_ALLOW_BUGS=1 the take then STOPS (exit 1). FILM_ALLOW_BUGS=1 = a DRAFT take
//   (pipeline validation, not a release): the failing step runs in a beat with no voice row (cut from the film) and the chapter order is the one that avoids the bug (FILM_P2_ORDER).
// usage: FILM_OUT=<take dir> [FILM_PORT=8840] [FILM_P2_ORDER=1,2,3,4,5,6,7] [FILM_ALLOW_BUGS=1] node prompts/film_nl_voice_rec.js   (the repo root must be served on FILM_PORT, 127.0.0.1)
//   ONE persistent browser profile (FILM_PROFILE, default ~/.cache/nl_film_part2_profile): the Vosk model is stored in it by an earlier run, so the take shows `§NL_VOICE model cached` (no 40 MB wait on camera).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require(path.join(os.homedir(), 'bim-ootb', 'tests', 'node_modules', 'playwright'));
const mic = require('./film_nl_voice_mic.js');
const OUT = process.env.FILM_OUT || path.join(os.homedir(), 'Videos', 'nl_tab_film', 'part2', 'take1');
const PORT = +(process.env.FILM_PORT || 8840), BASE = 'http://127.0.0.1:' + PORT;
const WAVDIR = process.env.FILM_WAVS || path.join(os.homedir(), 'Videos', 'nl_tab_film', 'part2', 'wav');
const PROFILE = process.env.FILM_PROFILE || path.join(os.homedir(), '.cache', 'nl_film_part2_profile');
const ORDER = (process.env.FILM_P2_ORDER || '1,2,3,4,5,6,7').split(',').map(Number), ALLOW_BUGS = process.env.FILM_ALLOW_BUGS === '1';
const BEAT_MIN = JSON.parse(fs.readFileSync(path.join(__dirname, 'film_nl_voice_beat_min.json'), 'utf8')).beats;
const LINES = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(__dirname, 'film_nl_voice_lines.json'), 'utf8')).lines.map(l => [l.id, l]));
const MAN = JSON.parse(fs.readFileSync(path.join(WAVDIR, 'manifest.json'), 'utf8'));
fs.mkdirSync(OUT, { recursive: true });
const LOG = fs.createWriteStream(path.join(OUT, 'take.log')), CON = fs.createWriteStream(path.join(OUT, 'console.log'));
let T0 = Date.now();
const now = () => (Date.now() - T0) / 1000, ts = () => now().toFixed(3);
const L = s => { console.log(s); LOG.write(s + '\n'); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const facts = {};
const fact = (k, v) => { facts[k] = v; L('§FILM_FACT ' + k + ' ' + v); };

// ── spoken numbers (plain words; ≥ 1,000 rounded to two figures with "about"; decimals digit by digit) ──
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function w99(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''); }
function w999(n, inner) { if (n < 100) return w99(n); const h = Math.floor(n / 100), r = n % 100; return (h === 1 && !inner ? 'a hundred' : ONES[h] + ' hundred') + (r ? ' and ' + w99(r) : ''); }
function words(n) { n = Math.round(n); if (n < 1000) return w999(n); const k = Math.floor(n / 1000), r = n % 1000; return (k === 1 ? 'a thousand' : w999(k) + ' thousand') + (r ? (r < 100 ? ' and ' + w99(r) : ' ' + w999(r, true)) : ''); }
function spoken(n) { if (n < 1000) return words(n); const p = Math.pow(10, String(Math.round(n)).length - 2), r = Math.round(n / p) * p; return (r === n ? '' : 'about ') + words(r); }
function spokenDec(x) { const s = String(+(+x).toFixed(2)), [i, f] = s.split('.'); return words(+i) + (f ? ' point ' + f.split('').map(d => ONES[+d]).join(' ') : ''); }
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const num = s => { const m = /([\d][\d,]*(?:\.\d+)?)/.exec(String(s)); return m ? +m[1].replace(/,/g, '') : NaN; };
const spokenFact = (k, n) => { fact(k + '_spoken', spoken(n)); fact(k + '_Spoken', cap(spoken(n))); };

(async () => {
  L('§FILM_TAKE start ' + new Date().toISOString() + ' out=' + OUT + ' base=' + BASE + ' order=' + ORDER.join(',') + ' allow_bugs=' + ALLOW_BUGS + ' profile=' + PROFILE);
  // software GL as Part 1 (SwiftShader on ANGLE's Vulkan backend = the headless default with --enable-unsafe-swiftshader); the autoplay flag lets the fake microphone's AudioContext run
  const ctx = await chromium.launchPersistentContext(PROFILE, { headless: true, viewport: { width: 1920, height: 1080 }, colorScheme: 'dark', serviceWorkers: 'block', acceptDownloads: true,
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'], recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } } });
  L('§FILM_GL headless chromium ' + ctx.browser().version());
  await ctx.addInitScript(mic.INIT);
  const pg = ctx.pages()[0] || await ctx.newPage(); T0 = Date.now(); pg.setDefaultTimeout(180000); L('§FILM_T0 page created (video t=0) ' + new Date(T0).toISOString());
  let pageErr = 0, conErr = 0, runs = 0, downloads = 0; const watchers = [], voiceLines = [];
  pg.on('dialog', d => { L('§FILM_DIALOG ' + d.type() + ' ' + JSON.stringify(d.message().slice(0, 140)) + ' (accepted)'); d.accept(); });
  pg.on('download', d => { downloads++; L('§FILM_DOWNLOAD ' + d.suggestedFilename()); });
  pg.on('console', m => { const t = m.text(), line = '[' + ts() + '] ' + m.type() + ' ' + t; CON.write(line + '\n');
    if (/§NL_VOICE|§FAKE_MIC|§ERP_NL_PORT help|§NL_TAB (bye|building|run_failed)/.test(t)) { voiceLines.push({ t: now(), s: t }); L('§FILM_PAGE t=' + ts() + ' ' + t.replace(/^\[[^\]]*\]\s*/, '').slice(0, 220)); }
    if (/§NL_PORT run "/.test(t)) runs++;
    if (m.type() === 'error') { conErr++; const lo = m.location() || {}; L('§CONSOLE_ERR t=' + ts() + ' ' + t.slice(0, 200) + (lo.url ? ' url=' + lo.url : '')); }
    watchers.slice().forEach(w => { if (w.re.test(t)) { w.hit(t); watchers.splice(watchers.indexOf(w), 1); } }); });
  pg.on('pageerror', e => { pageErr++; L('§PAGEERR t=' + ts() + ' ' + String(e && e.message || e).slice(0, 300)); });
  const waitConsole = (re, ms) => new Promise((res, rej) => { const w = { re, hit: res }; watchers.push(w); setTimeout(() => { const i = watchers.indexOf(w); if (i >= 0) { watchers.splice(i, 1); rej(new Error('timeout waiting for ' + re)); } }, ms || 60000); });
  const settled = async () => { await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))); };
  const bug = (name, detail) => { L('§FILM_BUG ' + name + ' ' + detail); if (!ALLOW_BUGS) throw new Error('PRODUCT BUG ' + name + ': ' + detail + ' (the take stops; FILM_ALLOW_BUGS=1 records a DRAFT around it)'); };

  const VIEWER_URL = '../viewer/viewer.html?db=' + encodeURIComponent('../buildings/HHS_Office_Federated_extracted.db') + '&bld=HHS_Office_Federated';
  const ERP_URL = '../erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin';
  await pg.goto(BASE + '/prompts/film_nl_tab_stage.html?db=' + encodeURIComponent('../buildings/HHS_Office_Federated_extracted.db') + '&bld=HHS_Office_Federated&nlz=1&_=' + Date.now());
  const V = pg.frameLocator('#viewer'), N = pg.frameLocator('#nl');
  const viewerReady = () => pg.waitForFunction(() => { const w = document.getElementById('viewer').contentWindow, A = w && w.APP; return !!(A && A.db && A.activeBuilding && A.buildingsRendered && A.buildingsRendered.has(A.activeBuilding) && !A.streaming); }, null, { timeout: 600000, polling: 500 });
  await viewerReady(); L('§FILM_VIEWER_LOADED t=' + ts());
  const leftFrame = () => pg.frames().find(f => /viewer\/viewer\.html|erp\/idempiere\.html/.test(f.url()));
  let vf = leftFrame();
  fact('webgl_renderer', JSON.stringify(await vf.evaluate(() => { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); const e = g && g.getExtension('WEBGL_debug_renderer_info'); return g ? (e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)) : 'none'; })));
  { let best = null; for (let k = 0; k < 7; k++) { const a = now(), p = await pg.evaluate(() => performance.now()), b = now(); if (!best || b - a < best.rt) best = { rt: b - a, t: (a + b) / 2, p }; }
    L('§FILM_CLOCK node_t=' + best.t.toFixed(4) + ' page_ms=' + best.p.toFixed(1) + ' roundtrip_ms=' + (best.rt * 1000).toFixed(1)); }
  await vf.evaluate(() => (window.APP.loadNavigate ? window.APP.loadNavigate() : null)); L('§FILM_WARMUP loadNavigate done t=' + ts());
  fact('viewer_building', await vf.evaluate(() => window.APP.activeBuilding));
  // the NL tab opens beside the viewer BEFORE the first beat (Part 2 starts with both panes up: the user presses Listen on camera)
  await pg.evaluate(() => window.stageTwo()); await N.locator('#status.linked').waitFor({ timeout: 120000 });
  { const st = await N.locator('#status').textContent(); fact('nl_status', JSON.stringify(st)); fact('nl_building', (/: (.+?) · /.exec(st) || [])[1]); fact('nl_elements', num(st.split('·').pop())); }
  const NLF = () => pg.frames().find(f => /nl\/index\.html/.test(f.url()));
  await sleep(4000); await settled();

  // ── the person: a pointer ring moved to the element, then a real click ──
  async function pointAt(loc) { await loc.scrollIntoViewIfNeeded(); const b = await loc.boundingBox(); if (!b) throw new Error('no box for click');
    await pg.evaluate(([x, y]) => window.stagePtr(x, y), [b.x + b.width / 2, b.y + b.height / 2]); await sleep(450); return b; }
  async function click(loc, label) { await pointAt(loc); await pg.evaluate(() => window.stagePtrDown(1)); await loc.click(); L('§FILM_CLICK ' + label + ' t=' + ts()); await sleep(140); await pg.evaluate(() => window.stagePtrDown(0)); }
  const nlEval = fn => N.locator('body').evaluate(fn);
  const oneState = () => nlEval(() => {   // the ONE view's state from the DOM (as Part 1): overlaps (8 px allowance), the box vs the header, what is out of the pane
    const wrap = document.getElementById('oneWrap').getBoundingClientRect(), bxr = document.getElementById('oneBox').getBoundingClientRect();
    const gs = [...document.querySelectorAll('#osvg g.node')].map(g => { const r = g.getBoundingClientRect(), c = g.getAttribute('class') || ''; return { x: r.left, y: r.top, w: r.width, h: r.height, c, lab: (g.querySelector('text.lab') || {}).textContent || '', title: (g.querySelector('title') || {}).textContent || '', inview: r.left >= wrap.left && r.right <= wrap.right && r.top >= wrap.top && r.bottom <= wrap.bottom }; });
    const hit = (a, b) => a.x < b.x + b.w - 8 && b.x < a.x + a.w - 8 && a.y < b.y + b.h - 8 && b.y < a.y + a.h - 8, B = { x: bxr.left, y: bxr.top, w: bxr.width, h: bxr.height };
    let ov = 0; for (let i = 0; i < gs.length; i++) { if (hit(gs[i], B)) ov++; for (let j = i + 1; j < gs.length; j++) if (hit(gs[i], gs[j])) ov++; }
    const has = (g, k) => new RegExp('(^| )' + k + '( |$)').test(g.c);
    return { scale: (document.getElementById('oneStage') || { dataset: {} }).dataset.s || 'n/a', boxTop: Math.round(bxr.top), wrapTop: Math.round(wrap.top), n: gs.length, cands: gs.filter(g => has(g, 'cand')), here: gs.filter(g => has(g, 'here')), off: gs.filter(g => has(g, 'off') || has(g, 'offact')), overlaps: ov,
      ans: document.getElementById('oneAns').textContent || '', ansCls: document.getElementById('oneAns').className, mic: (document.getElementById('oneMicState') || {}).textContent || '', micColor: (document.getElementById('oneMicState') || { style: {} }).style.color || '', box: document.getElementById('oq').value, ed: document.getElementById('oneEd').classList.contains('on') }; });
  let ovMax = 0;
  async function oneFacts(tag) { const s = await oneState(); ovMax = Math.max(ovMax, s.overlaps);
    fact('one_scale_' + tag, s.scale); fact('one_overlaps_' + tag, s.overlaps); fact('one_box_clipped_' + tag, (s.boxTop < s.wrapTop) + ' (box top ' + s.boxTop + ', pane top ' + s.wrapTop + ')'); fact('one_nodes_' + tag, s.n);
    if (s.overlaps > 0) throw new Error('overlap in the ONE view after "' + tag + '": ' + s.overlaps);
    if (s.boxTop < s.wrapTop) throw new Error('the ONE box is under the header after "' + tag + '"'); return s; }
  const lastTurn = () => nlEval(() => { const t = [...document.querySelectorAll('#log .turn')].pop(); return t ? { cls: t.className, q: (t.querySelector('.q') || {}).textContent || '', a: (t.querySelector('.a') || {}).textContent || '' } : null; });
  const turnCount = () => nlEval(() => document.querySelectorAll('#log .turn').length);
  async function waitTurn(n0, ms) { const t1 = Date.now(); while (Date.now() - t1 < (ms || 60000)) { if (await turnCount() > n0) return lastTurn(); await sleep(150); } throw new Error('no new turn'); }

  // ── a beat (as Part 1) + the USER's clips: user clips are anchored at their play start; narrators wait for them (+0.3 s), exactly as the assembler places them ──
  let curBeat = null, curMark = null, userEv = [];
  const mark = () => { curMark = now(); L('§FILM_MARK ' + curBeat + ' t=' + curMark.toFixed(3)); };
  async function beat(id, act) {
    const t0 = now(); curBeat = id; curMark = null; userEv = []; L('§FILM_BEAT ' + id + ' t=' + t0.toFixed(3));
    await act(t0); await settled(); const tr = now(); L('§FILM_READY ' + id + ' t=' + tr.toFixed(3));
    const ev = userEv.map(u => ({ at: u.t, user: true, d: u.end - u.t }));
    for (const [suf, at] of [['', t0 + 0.3], ['_m', curMark], ['_r', tr]]) { const d = BEAT_MIN[id + suf]; if (d == null) continue; if (at == null) throw new Error('beat ' + id + ' has a ' + suf + ' row but no anchor'); ev.push({ at, user: false, d }); }
    ev.sort((a, b) => a.at - b.at); let end = t0, need = tr + 2.0;
    for (const e of ev) { const st = e.user ? e.at : Math.max(e.at, end + 0.3); end = Math.max(end, st + e.d); need = Math.max(need, end + 1.6); }
    const w = need - now(); if (w > 0) await sleep(w * 1000);
    L('§FILM_BEAT_END ' + id + ' t=' + ts()); curBeat = null;
  }
  const sleepUntil = async t => { const w = t - now(); if (w > 0) await sleep(w * 1000); };
  // say(): play the user's clip into the fake microphone; the page's recogniser must hear it and (for a list term) snap it. Returns { heard, snapped }.
  async function say(id, expect, opt) {
    opt = opt || {}; const w = waitConsole(opt.re || /§NL_VOICE (snap heard=|confirm yes)/, opt.ms || 90000), n0 = await turnCount(), r0 = runs;
    const p = await mic.play(NLF(), path.join(WAVDIR, id + '.wav')), tp = (p.startEpochMs - T0) / 1000, end = tp + MAN[id].speech_end_s;
    if (curBeat) { userEv.push({ t: tp, end }); L('§FILM_USER ' + curBeat + ' ' + id + ' t=' + tp.toFixed(3) + ' end=' + end.toFixed(3) + ' dur=' + p.dur.toFixed(3)); } else L('§FILM_USER_CUT ' + id + ' t=' + tp.toFixed(3));
    const line = await w, tr = now(); let heard, snapped;
    if (/confirm yes/.test(line)) { heard = 'yes'; snapped = 'yes'; } else { const m = /heard=(".*?")(?: unk=1)? -> (null|".*")$/.exec(line); heard = JSON.parse(m[1]); snapped = m[2] === 'null' ? null : JSON.parse(m[2]); }
    const ok = expect === undefined ? true : snapped === expect;
    L('§FILM_VOICE ' + id + ' said=' + JSON.stringify(LINES[id].text) + ' heard=' + JSON.stringify(heard) + ' snapped=' + JSON.stringify(snapped) + ' expected=' + JSON.stringify(expect === undefined ? '(any)' : expect) + ' ' + (ok ? 'OK' : 'WRONG') + ' result_after_play_s=' + (tr - tp).toFixed(2) + ' turns_before=' + n0 + ' runs_before=' + r0);
    if (!ok) throw new Error('the page snapped "' + heard + '" to ' + JSON.stringify(snapped) + ', expected ' + JSON.stringify(expect) + ' (' + id + ')');
    return { heard, snapped, n0, r0, tPlay: tp };
  }
  const acted = (id, v) => L('§FILM_VOICE_ACTED ' + id + ' acted=' + JSON.stringify(v));
  // between beats (cut out of the film): the person clicks the empty sky in the viewer (its own deselect), then wait for smooth frames
  async function frameGap(ms) { return pg.evaluate(ms => new Promise(res => { let mx = 0, last = performance.now(); const t0 = last; const f = () => { const t = performance.now(); mx = Math.max(mx, t - last); last = t; if (t - t0 < ms) requestAnimationFrame(f); else res(mx); }; requestAnimationFrame(f); }), ms); }
  async function smooth(label) { const t1 = Date.now(); let g = 1e9; while (Date.now() - t1 < 60000) { g = await frameGap(700); if (g < 120) break; } L('§FILM_SMOOTH ' + label + ' maxgap_ms=' + Math.round(g) + ' waited_s=' + ((Date.now() - t1) / 1000).toFixed(1)); }
  async function clearViewer() { const vb = await pg.locator('#viewer').boundingBox(); const x = vb.x + 70, y = vb.y + 90;
    await pg.evaluate(([x, y]) => window.stagePtr(x, y), [x, y]); await sleep(500); await pg.mouse.click(x, y); L('§FILM_CLEAR viewer deselect t=' + ts()); await smooth('after-clear'); }
  const chapter = n => L('§FILM_CHAPTER ' + n + ' t=' + ts());

  { const a = now(); await pg.evaluate(() => window.stageSync(1)); L('§FILM_SYNC on t=' + a.toFixed(3) + ' painted_t=' + ts()); await sleep(1200); await pg.evaluate(() => window.stageSync(0)); L('§FILM_SYNC off t=' + ts()); await sleep(1500); }
  await smooth('before-first');

  // ═══ the chapters (storyboard ids; FILM_P2_ORDER sets the order) ═══
  const CH = {
    1: async () => {   // the user presses Listen; "Help me." → the viewer's Find › Ask opens
      chapter(1);
      await beat('b1_help', async t0 => {
        await sleep(500); await click(N.locator('#oneMic'), 'Listen (#oneMic)'); await N.locator('#oneMicState').filter({ hasText: 'listening' }).waitFor({ timeout: 300000 });
        fact('mic_state', JSON.stringify(await N.locator('#oneMicState').textContent()));
        const li = voiceLines.map(v => v.s).filter(s => /listening engine=vosk phrases=/.test(s)).pop(); fact('list_n', num(/phrases=(\d+)/.exec(li || '')[1])); spokenFact('list', facts.list_n);
        fact('model_cached', voiceLines.some(v => /model cached/.test(v.s))); await sleep(700);
        const r = await say('u_help1', 'help me'); const t = await waitTurn(r.n0); mark(); fact('help_answer', JSON.stringify(t.a)); acted('u_help1', t.a);
        await vf.waitForFunction(() => { const b = document.querySelector('#find-mode-ask'); return !!(b && b.offsetParent !== null); }, null, { timeout: 30000 });
        fact('find_ask_open', await vf.evaluate(() => { const b = document.querySelector('#find-mode-ask'); return !!(b && b.offsetParent !== null); })); await sleep(600);
      });
      await click(V.locator('#find-close'), 'viewer Find ×'); await sleep(400); await pg.evaluate(() => window.stagePtrHide());
    },
    2: async () => {   // ASK BY VOICE
      chapter(2);
      await beat('b2_slabs', async t0 => {
        await sleepUntil(t0 + 0.3 + BEAT_MIN.b2_slabs + 0.5); const r = await say('u_slabs', 'how many slabs'); const t = await waitTurn(r.n0); mark();
        fact('slabs_answer', JSON.stringify(t.a)); fact('slabs_n', num(t.a)); spokenFact('slabs', num(t.a)); acted('u_slabs', t.a); await sleep(500); const s = await oneFacts('slabs'); fact('slabs_here', JSON.stringify(s.here.map(g => g.title.slice(0, 60))));
      });
      await beat('b2_level2', async t0 => {
        await sleep(300); const r = await say('u_level2', 'and on level 2'); const t = await waitTurn(r.n0); mark(); fact('l2_answer', JSON.stringify(t.a)); fact('l2_n', num(t.a)); spokenFact('l2', num(t.a));
        fact('l2_followup', /follow-up of/.test(t.a)); acted('u_level2', t.a); await sleep(500); await oneFacts('level2');
      });
    },
    3: async () => {   // RUN BY VOICE: "night" runs the feature in the viewer
      await clearViewer(); chapter(3);
      await beat('b3_night', async t0 => {
        await sleepUntil(t0 + 0.3 + BEAT_MIN.b3_night + 0.5); fact('night_before', await vf.evaluate(() => !!window.APP._nightMode));
        const run = waitConsole(/§NL_PORT run "/, 90000); const r = await say('u_night', 'Night'); const rl = await run; mark(); fact('run_feature', JSON.stringify(rl.replace(/^.*§NL_PORT run /, '')));
        await waitTurn(r.n0); await sleep(700); await settled(); fact('night_after', await vf.evaluate(() => !!window.APP._nightMode)); fact('night_word', facts.night_after === true ? 'on' : 'off'); acted('u_night', 'night_after=' + facts.night_after);
        if (facts.night_after !== true) throw new Error('Night did not turn on in the viewer');
      });
      // between beats (cut): Night off again, by the same voice
      { const run = waitConsole(/§NL_PORT run "/, 90000); await say('u_night', 'Night'); await run; await sleep(700); fact('night_off_between', !(await vf.evaluate(() => !!window.APP._nightMode))); await smooth('after-night-off'); }
    },
    4: async () => {   // SET BY VOICE: "sun palette" opens the control; the slider moves; the canvas follows
      chapter(4);
      await beat('b4_sun', async t0 => {
        await sleep(400); const sun0 = await vf.evaluate(() => window.APP.sun.intensity); fact('sun_before', +sun0.toFixed(2)); fact('sun_before_spoken', spokenDec(sun0));
        const r = await say('u_sun', 'Sun · Palette'); const t = await waitTurn(r.n0); mark(); fact('sun_answer', JSON.stringify(t.a)); acted('u_sun', t.a);
        const rng = N.locator('#oneEd input[type=range]'); await rng.waitFor({ timeout: 30000 }); await sleep(500);
        // a real drag with the mouse (take2 found: after each keyboard step the editor is repainted by the viewer's echo, so the slider loses focus and only the first key counts); `change` fires on release
        fact('sun_slider', JSON.stringify(await rng.evaluate(e => ({ min: e.min, max: e.max, step: e.step, value: e.value }))));
        const b = await rng.boundingBox(), fr = v => b.x + 8 + (b.width - 16) * v / 5, y = b.y + b.height / 2, x0 = fr(sun0), x1 = fr(2.5);
        await pg.evaluate(([x, y]) => window.stagePtr(x, y), [x0, y]); await sleep(450); await pg.mouse.move(x0, y); await pg.mouse.down(); await pg.evaluate(() => window.stagePtrDown(1));
        for (let k = 1; k <= 12; k++) { const x = x0 + (x1 - x0) * k / 12; await pg.mouse.move(x, y); await pg.evaluate(([x, y]) => window.stagePtr(x, y), [x, y]); await sleep(70); }
        await pg.mouse.up(); await pg.evaluate(() => window.stagePtrDown(0)); L('§FILM_DRAG the Sun slider ' + sun0.toFixed(2) + ' -> about 2.5 t=' + ts()); await sleep(1200); await settled();
        const sun1 = await vf.evaluate(() => window.APP.sun.intensity); fact('sun_after', +sun1.toFixed(2)); fact('sun_after_spoken', spokenDec(sun1)); fact('sun_editor_text', JSON.stringify(await N.locator('#oneEd').innerText()));
        if (!(sun1 < sun0 - 0.5)) throw new Error('the viewer\'s sun did not follow the slider: ' + sun0 + ' -> ' + sun1); await pg.evaluate(() => window.stagePtrHide());
      });
    },
    5: async () => {   // WHEN IT DOES NOT HEAR YOU: a phrase outside the list → "not one of the choices", nothing runs
      chapter(5);
      await beat('b5_pretty', async t0 => {
        await sleepUntil(t0 + 0.3 + BEAT_MIN.b5_pretty + 0.5); const r = await say('u_pretty', null); await sleep(400); mark(); const s = await oneState();
        fact('pretty_heard', JSON.stringify(r.heard)); fact('pretty_state', JSON.stringify(s.mic)); fact('pretty_ran', runs - r.r0); fact('pretty_new_turns', (await turnCount()) - r.n0); acted('u_pretty', 'ran=' + (runs - r.r0) + ' turns=' + ((await turnCount()) - r.n0) + ' state=' + s.mic);
        if (runs - r.r0 !== 0 || (await turnCount()) !== r.n0) throw new Error('an unlisted phrase ran something'); if (!/not one of the choices/.test(s.mic)) throw new Error('no "not one of the choices" line: ' + s.mic);
      });
    },
    6: async () => {   // THE ERP, THE SAME WAY: the left pane switches app; the NL tab relinks; "Help me" → How To; "sales order" → the window
      await sleep(300); chapter(6);
      await beat('b6_switch', async t0 => {
        await sleep(500); await pg.evaluate(() => window.stagePtrHide());
        await pg.evaluate(u => window.stageLeft(u), ERP_URL); await N.locator('#status.linked').filter({ hasText: 'erp' }).waitFor({ timeout: 300000 }); mark();
        const st = await N.locator('#status').textContent(); fact('erp_status', JSON.stringify(st)); fact('erp_entries', num(/(\d[\d,]*) menu entries/.exec(st)[1])); spokenFact('erp_entries', facts.erp_entries);
        await sleep(2500); vf = leftFrame(); fact('erp_nodes', (await oneState()).n);
      });
      const helpTry = async () => {   // "Help me" in the ERP: the page's ONE help door (How To, question box focused). Evidence = the port's own line.
        const r = await say('u_help2', 'help me'); const t = await waitTurn(r.n0); await sleep(800); const hl = voiceLines.map(v => v.s).filter(s => /§ERP_NL_PORT help/.test(s)).pop() || '(no §ERP_NL_PORT help line)';
        const ok = /help -> [^n]/.test(hl) && !/null/.test(hl); fact('erp_help_line', JSON.stringify(hl)); fact('erp_help_answer', JSON.stringify(t.a)); acted('u_help2', t.a); return ok; };
      if (ALLOW_BUGS) { await beat('x6_help_attempt', async () => { const ok = await helpTry(); if (!ok) bug('erp_help_not_wired', 'ERP "Help me": ' + facts.erp_help_line + ' · NL says ' + facts.erp_help_answer + ' (erp/idempiere.html passes no host.help to ErpNlPort)'); }); }
      else { await beat('b6_help', async () => { const ok = await helpTry(); mark(); if (!ok) bug('erp_help_not_wired', 'ERP "Help me": ' + facts.erp_help_line + ' · NL says ' + facts.erp_help_answer); await sleep(600); }); }
      await beat('b6_sales', async t0 => {
        await sleep(400); const r = await say('u_sales', 'Sales Order'); const t = await waitTurn(r.n0); mark(); fact('erp_answer', JSON.stringify(t.a)); acted('u_sales', t.a);
        await sleep(1200); const tab = await leftFrame().evaluate(() => { const x = document.querySelector('#idmp-wintabs .idmp-wintab.active .lbl'); return x ? x.textContent : null; }); fact('erp_window', tab);
        if (tab !== 'Sales Order') throw new Error('the ERP did not open Sales Order: ' + tab);
      });
    },
    7: async () => {   // A FINAL ACT ASKS FIRST: Export (consequence 'final') waits for "yes"
      if (ORDER.indexOf(7) > ORDER.indexOf(6)) {   // the storyboard order: the left pane goes back to the viewer (the NL tab must relink to it WITH its building)
        await pg.evaluate(u => window.stageLeft(u), VIEWER_URL); await viewerReady(); vf = leftFrame(); await sleep(6000);
        // take4 measured: the viewer's own APP is loaded ~16 s before the NL tab says so (it showed "(unnamed building) · 0 elements", then followed with a 'change'); wait for the building, log the lag as a finding
        const tw = now(); fact('viewer_back_status_at_load', JSON.stringify(await N.locator('#status').textContent()));
        try { await N.locator('#status.linked').filter({ hasText: 'HHS_Office_Federated' }).waitFor({ timeout: 180000 }); } catch (e) { bug('relink_viewer_no_building', 'after the left pane went ERP -> viewer the NL tab never followed the loaded building within 180 s: ' + JSON.stringify(await N.locator('#status').textContent())); }
        fact('relink_wait_s', +(now() - tw).toFixed(1)); fact('viewer_back_status', JSON.stringify(await N.locator('#status').textContent())); await sleep(1500);
      }
      await sleep(300); chapter(7);
      await beat('b7_export', async t0 => {
        await sleep(500); const pend = waitConsole(/§NL_VOICE confirm pending/, 90000); const r = await say('u_export', 'Export'); const pl = await pend; mark();
        fact('export_pending', JSON.stringify(pl.replace(/^.*§NL_VOICE /, ''))); fact('export_pending_state', JSON.stringify((await oneState()).mic)); fact('export_ran_before_yes', runs - r.r0); acted('u_export', 'pending, runs=' + (runs - r.r0));
        if (runs - r.r0 !== 0) throw new Error('Export ran before the yes');
      });
      await beat('b7_yes', async t0 => {
        await sleep(300); const run = waitConsole(/§NL_PORT run "Export"/, 90000); const r = await say('u_yes', 'yes'); const rl = await run; await sleep(900);
        fact('export_ran', JSON.stringify(rl.replace(/^.*§NL_PORT run /, ''))); fact('export_downloads', downloads); const t = await lastTurn(); fact('export_answer', JSON.stringify(t.a)); acted('u_yes', t.a);
      });
    }
  };
  for (const n of ORDER) await CH[n]();

  // ═══ 8 · NOT BUILT YET = a card (assembly) · 9 · the promise over the two panes ═══
  chapter(8);
  await beat('b9_promise', async () => { await pg.evaluate(() => window.stagePtrHide()); await sleep(250); });
  chapter(9); await sleep(1500);
  { await sleep(500); const a = now(); await pg.evaluate(() => window.stageSync(1)); L('§FILM_SYNC2 on t=' + a.toFixed(3) + ' painted_t=' + ts()); await sleep(1200); await pg.evaluate(() => window.stageSync(0)); L('§FILM_SYNC2 off t=' + ts()); await sleep(800); }
  fact('one_overlaps', ovMax);
  L('§FILM_SUMMARY pageerr=' + pageErr + ' console_err=' + conErr + ' facts=' + Object.keys(facts).length + ' runs=' + runs + ' end_t=' + ts());
  const vid = pg.video(); await ctx.close(); const vp = await vid.path(); const raw = path.join(OUT, 'raw.webm'); fs.renameSync(vp, raw);
  L('§FILM_RAW ' + raw + ' bytes=' + fs.statSync(raw).size); LOG.end(); CON.end();
})().catch(e => { L('§FILM_FAIL ' + (e && e.stack || e)); process.exitCode = 1; setTimeout(() => process.exit(1), 500); });
