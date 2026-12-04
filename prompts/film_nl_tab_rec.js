#!/usr/bin/env node
// ⚠ DO NOT REMOVE — the take of the NL-tab explainer film (prompts/FILM_NL_TALKBOX.md STORYBOARD v2, owner OK 2026-12-04). READ THE TAKE LOG AFTER EVERY RUN: exit code is not evidence.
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

  await pg.goto(BASE + '/prompts/film_nl_tab_stage.html?db=' + encodeURIComponent('../buildings/HHS_Office_Federated_extracted.db') + '&bld=HHS_Office_Federated');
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
  async function typeQ(text) { const q = N.locator('#q'); await click(q, 'the NL box'); await q.pressSequentially(text, { delay: 110 }); L('§FILM_TYPED "' + text + '" t=' + ts()); }
  async function key(k, label) { await N.locator('#q').press(k); L('§FILM_KEY ' + (label || k) + ' t=' + ts()); await sleep(380); }
  const nlEval = fn => N.locator('body').evaluate(fn);
  const lastTurn = () => nlEval(() => { const t = [...document.querySelectorAll('#log .turn')].pop(); return t ? { cls: t.className, q: (t.querySelector('.q') || {}).textContent || '', a: (t.querySelector('.a') || {}).textContent || '', chips: [...t.querySelectorAll('.chip')].map(c => c.textContent) } : null; });
  const turnCount = () => nlEval(() => document.querySelectorAll('#log .turn').length);
  const rowsNow = () => nlEval(() => [...document.querySelectorAll('#l1 .row')].map(r => { const b = r.querySelector('.band'); return { t: r.querySelector('.t').textContent, act: b.classList.contains('act'), bg: b.style.background || '', title: b.title || '' }; }));
  async function waitTurn(n0, ms) { const t1 = Date.now(); while (Date.now() - t1 < Math.max(ms || 0, 240000)) { if (await turnCount() > n0) return lastTurn(); await sleep(150); } throw new Error('no new turn'); }
  async function waitBands(ms) { const t1 = Date.now(); while (Date.now() - t1 < (ms || 30000)) { const r = await rowsNow(); if (r.length && r.every(x => x.act || x.title)) return r; await sleep(150); } return rowsNow(); }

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

  // ═══ 1 · JUST START TYPING ═══
  chapter(1);
  await beat('b1_type', async () => {
    const feat = await nlEval(() => { const s = [...document.querySelectorAll('#l2 .sec')].map(x => x.textContent).find(x => /^Do \(/.test(x)); return s || ''; });
    fact('nl_features', num(feat)); await sleep(1500); await typeQ('do'); const r = await waitBands(); fact('do_rows', JSON.stringify(r.map(x => x.t + (x.act ? ' [action]' : ' [' + x.title + ']')))); });
  await beat('b1_pick', async () => {
    const r = await rowsNow(), i = r.findIndex(x => x.t === 'show doors'); if (i < 0) throw new Error('show doors not offered: ' + JSON.stringify(r));
    for (let k = 0; k <= i; k++) await key('ArrowDown', '↓');
    const n0 = await turnCount(), sel = waitConsole(/§NL_PORT select n=\d+/, 90000);
    await key('Enter', 'Enter (show doors)'); const t = await waitTurn(n0); mark(); fact('doors_answer', JSON.stringify(t.a)); const n = num(t.a); fact('doors_n', n); spokenFact('doors', n);
    const s = await sel; fact('doors_lit', num(s.split('select n=')[1])); L('§FILM_VIEWER ' + s.slice(0, 160)); await sleep(800);
  });

  await clearViewer();
  // ═══ 2 · THE COLOUR TELLS YOU ═══
  chapter(2);
  await beat('b2_type', async () => { await typeQ('win'); const r = await waitBands(); fact('win_rows', JSON.stringify(r.map(x => x.t + (x.act ? ' [action]' : ' [' + x.title + '] bg=' + x.bg)))); const w = r.find(x => /windows/.test(x.t)); fact('windows_band', JSON.stringify(w ? w.bg : '')); });
  await beat('b2_pick', async () => {
    const r = await rowsNow(), i = r.findIndex(x => x.t === 'how many windows'); if (i < 0) throw new Error('how many windows not offered');
    for (let k = 0; k <= i; k++) await key('ArrowDown', '↓');
    const n0 = await turnCount(); await key('Enter', 'Enter (how many windows)'); const t = await waitTurn(n0);
    fact('windows_answer', JSON.stringify(t.a)); const n = /^No results/.test(t.a) ? 0 : num(t.a); fact('windows_n', n);
    fact('windows_spoken', n === 0 ? 'no windows' : spoken(n) + ' windows');
    fact('legend', JSON.stringify(await N.locator('.legend').textContent()));
  });

  // ═══ 3 · A CONVERSATION ═══
  chapter(3);
  async function askTyped(text, tag, selects) {
    await typeQ(text); const n0 = await turnCount(), sel = selects ? waitConsole(/§NL_PORT select n=\d+/, 90000) : null;
    await key('Enter', 'Enter'); const t = await waitTurn(n0); mark(); fact(tag + '_answer', JSON.stringify(t.a));
    if (sel) { const s = await sel; fact(tag + '_lit', num(s.split('select n=')[1])); L('§FILM_VIEWER ' + s.slice(0, 160)); await sleep(800); }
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
  await beat('b4_ask', async () => { await sleep(700); const t = await askTyped('which walls are next to the stairs', 'refuse', false); fact('refuse_kind', /refusal/.test(t.cls) ? 'refusal' : t.cls); fact('refuse_alts', JSON.stringify(t.chips)); });
  await beat('b4_chip', async () => {
    const n0 = await turnCount(); await click(N.locator('#log .turn').last().locator('.chip', { hasText: 'compare walls vs stairs' }), 'chip "compare walls vs stairs"');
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

  // ═══ 6 · IT DOES, NOT ONLY ANSWERS ═══
  chapter(6);
  const FEATURE = process.env.FILM_FEATURE || 'Night';
  const cam = () => vf.evaluate(() => { const c = window.APP.camera; return JSON.stringify([c.position.x, c.position.y, c.position.z].map(v => +v.toFixed(2))); });
  // v3 (FILM_NL_TALKBOX §v3): the map is the shape of the typing — side by side, the Talk box drives the map (asked → core.locate → .node.here)
  await beat('b6_map', async () => {
    await sleep(1500); await click(N.locator('#split'), 'side by side'); await sleep(900);
    fact('split_on', await nlEval(() => document.body.classList.contains('split')));
    await typeQ('sla'); const r = await waitBands(); fact('sla_rows', JSON.stringify(r.map(x => x.t + (x.act ? ' [action]' : ''))));
    { const c = await nlEval(() => [...document.querySelectorAll('#svg g.node.cand')].map(g => (g.querySelector('title') || {}).textContent || ''));   // Part 1: typing unfolded the tree (G17 (1b-a))
      fact('map_cands', c.length); fact('map_cands_titles', JSON.stringify(c)); if (!c.length) throw new Error('typing sla marked no map node'); }
    const i = r.findIndex(x => !x.act && /^how many /.test(x.t)); if (i < 0) throw new Error('no "how many" row for sla: ' + JSON.stringify(r));
    for (let k = 0; k <= i; k++) await key('ArrowDown', '↓');
    const n0 = await turnCount(); await key('Enter', 'Enter (' + r[i].t + ')'); const t = await waitTurn(n0); mark(); fact('map_q', JSON.stringify(r[i].t)); fact('map_answer', JSON.stringify(t.a));
    { const q = r[i].t, t1 = Date.now(); let ok = false;   // .here may still be the item of an earlier chapter: wait for the node whose title is THIS question
      while (Date.now() - t1 < 60000) { ok = await N.locator('body').evaluate((_b, q) => { const g = document.querySelector('#svg g.node.here'), tt = g && g.querySelector('title'); return !!(tt && tt.textContent.startsWith('Ask: ' + q)); }, q).catch(() => false); if (ok) break; await sleep(200); }
      fact('map_here_is_typed', ok); if (!ok) throw new Error('the map did not walk to the typed item: ' + q); }
    await sleep(1200);
    const h = await nlEval(() => { const g = document.querySelector('#svg g.node.here'), tx = g ? [...g.querySelectorAll('text')].map(x => x.textContent).join(' | ') : '';
      const open = [...document.querySelectorAll('#svg g.node')].filter(x => /^▾/.test((x.querySelector('text.sub') || {}).textContent || '')).map(x => (x.querySelector('text.lab') || {}).textContent || '');
      const trail = (document.getElementById('trail') || {}).textContent || ''; const b = g && g.getBoundingClientRect(), w = document.getElementById('wrap').getBoundingClientRect();
      return { tx, open, trail, inView: !!(b && b.left >= w.left && b.right <= w.right && b.top >= w.top && b.bottom <= w.bottom) }; });
    fact('map_here', JSON.stringify(h.tx)); fact('map_path', JSON.stringify(h.open)); fact('map_trail', JSON.stringify(h.trail)); fact('map_here_in_view', h.inView);
    // the parent of the .here node, from the drawn tree: the highlighted edge that ends at .here starts at its parent's box (draw(): x1 = parent.x + W, y1 = parent.y + H/2)
    const par = await nlEval(() => { const g = document.querySelector('#svg g.node.here'); if (!g) return null; const box = g.querySelector('rect.box'), W = +box.getAttribute('width'), H = +box.getAttribute('height');
      const tr = g.getAttribute('transform').match(/translate\(([-\d.]+),([-\d.]+)\)/), hx = +tr[1], hy = +tr[2];
      for (const e of document.querySelectorAll('#svg path.edge.path')) { const m = e.getAttribute('d').match(/^M([-\d.]+),([-\d.]+) C.* ([-\d.]+),([-\d.]+)$/); if (!m) continue;
        if (Math.abs(+m[3] - hx) < 0.5 && Math.abs(+m[4] - (hy + H / 2)) < 0.5) { const px = +m[1] - W, py = +m[2] - H / 2;
          const pg_ = [...document.querySelectorAll('#svg g.node')].find(n => { const t = n.getAttribute('transform').match(/translate\(([-\d.]+),([-\d.]+)\)/); return t && Math.abs(+t[1] - px) < 0.5 && Math.abs(+t[2] - py) < 0.5; });
          return pg_ ? (pg_.querySelector('text.lab') || {}).textContent : '?'; } }
      return null; });
    fact('map_here_parent', JSON.stringify(par));
    { const off = await nlEval(() => [...document.querySelectorAll('#svg g.node.off')].map(g => (g.querySelector('title') || {}).textContent || ''));   // G17 (1b-c): what grows off the answer
      fact('map_offshoots', JSON.stringify(off)); fact('map_offshoots_n', off.length); fact('map_offshoots_acting', off.filter(t => /^Do \(on these elements\)/.test(t)).length); }
    fact('map_fallback_branch_open', h.open.some(x => /From the conversation/.test(x)));   // G17 T0 evidence: earlier chapters' questions not on the tree (reported, not a failure)
    const fromTalk = !par || /From the conversation/.test(par); fact('map_from_talk', fromTalk);
    if (fromTalk) throw new Error('the typed item is not on the map tree (fell back to From the conversation): ' + h.tx);
  });
  await clearViewer();
  await beat('b6_run', async () => {
    await sleep(1800); await click(N.locator('#tabMap'), 'Map'); await sleep(600);
    await click(N.locator('#svg g.node').filter({ hasText: 'features' }), 'map: Do'); await sleep(700);
    const feat = () => N.locator('#svg g.node').filter({ hasText: new RegExp('^' + FEATURE) });
    for (let k = 0; k < 8 && !(await feat().count()); k++) { await click(N.locator('#svg g.node.more').first(), 'map: + more'); await sleep(250); }
    const run = waitConsole(/§NL_PORT run "/, 60000);
    fact('night_before', await vf.evaluate(() => !!window.APP._nightMode));
    mark(); await click(feat().first(), 'map: ' + FEATURE);
    const r = await run; fact('run_feature', JSON.stringify(r.replace(/^.*§NL_PORT run /, ''))); await sleep(1500); await settled();
    fact('night_after', await vf.evaluate(() => !!window.APP._nightMode));
  });
  await beat('b6_health', async () => {
    { const n0 = await turnCount(); await typeQ('model health'); await key('Enter', 'Enter (model health = a branch name, G17 (3))'); const t = await waitTurn(n0); fact('health_turn', JSON.stringify(t.cls + ' | ' + t.a)); if (!/branch/.test(t.cls)) throw new Error('model health was not answered as a branch: ' + t.cls); }
    await N.locator('#svg g.node', { hasText: 'No storey' }).waitFor({ timeout: 60000 }); await sleep(600);
    const nodes = await nlEval(() => [...document.querySelectorAll('#svg g.node')].map(g => [...g.querySelectorAll('text')].map(t => t.textContent).join(' | ')).filter(s => /^(No |Storeys without|Take-off)/.test(s)));
    fact('health_nodes', JSON.stringify(nodes));
    const get = re => (nodes.find(s => re.test(s)) || '');
    const s = get(/^No storey/), m = get(/^No material/), g = get(/^No geometry/);
    const sn = num(s.split('|')[1]), mn = num(m.split('|')[1]), gn = num(g.split('|')[1]);
    fact('health_storey', sn); spokenFact('storey', sn); fact('health_storey_pct', num((/\((\d+)%\)/.exec(s) || [])[1]));
    fact('health_mat', mn); spokenFact('mat', mn); fact('health_mat_pct', num((/\((\d+)%\)/.exec(m) || [])[1]));
    fact('health_geo', gn); spokenFact('geo', gn);
  });

  { const r2 = waitConsole(/§NL_PORT run "/, 60000); await click(N.locator('#svg g.node').filter({ hasText: new RegExp('^' + FEATURE) }).first(), 'map: ' + FEATURE + ' again (off; between beats)');
    await r2; await sleep(1500); fact('night_off_before_ch7', !(await vf.evaluate(() => !!window.APP._nightMode))); await smooth('after-night-off'); }
  await click(N.locator('#split'), 'side by side off (between beats)'); await sleep(700); fact('split_off_before_ch7', !(await nlEval(() => document.body.classList.contains('split'))));
  // ═══ 7 · BY ITS ID ═══
  chapter(7);
  await beat('b7_id', async () => {
    await click(N.locator('#tabTalk'), 'Talk'); await sleep(900);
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
