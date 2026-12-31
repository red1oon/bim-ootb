#!/usr/bin/env node
// ⚠ DO NOT REMOVE — WITNESS W-ASK-CARDS (prompts/FIND_ASK_ANSWERS.md §FILM-ASK-FIX). Scope: the Ask answer cards and the Find loading message
// on Terminal, the real page, headless Chrome at 1600×700, keys and clicks as a user. Read the log after every run: exit code is not evidence.
// PROVES: viewer/find_ask.js, viewer/main.js
// ISSUES: F1 a new answer card lands below the visible list · F2 "Loading Find…" stays on the status line after Find is open · F3 a long exit name
//   is cut off at the card's right edge. F1-keep: the scroll fix must not move a list the user scrolled when nothing was answered.
// LIVE_URL ('1' = the public site) judges the released viewer at the address the front door's Terminal tile opens (bim-compiler prompts/BETA_LANE.md §LIVE-CHECKS):
//   it says the version (§LIVE_VERSION) and adds the check-sheet rows V2 (a total), V3 (a clash count), V4 (a route with length and doors), with a red control. Unset: as before.
// Env: GPU=real|sw · BLD_DIR (default ~/bim-ootb/buildings; Terminal_extracted.db + its _geo/_library files are served from there) · ROOT · LOG · LOAD_MS
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const puppeteer = require('/home/red1/bim-compiler/node_modules/puppeteer');
const { serveBuilding } = require('../../witness_kit/serve');
const { liveBase, liveVersion, tileUrl } = require('../../witness_kit/live');

const ROOT = path.resolve(process.env.ROOT || path.join(__dirname, '..', '..'));
const BLD_DIR = process.env.BLD_DIR || path.join(os.homedir(), 'bim-ootb', 'buildings');
const LOG = process.env.LOG || path.join(os.tmpdir(), 'witness_ask_cards.log');
const LOAD_MS = +(process.env.LOAD_MS || 600000);
fs.writeFileSync(LOG, '');
const raw = (s) => fs.appendFileSync(LOG, s + '\n');
const log = (s) => { console.log(s); raw(s); };
const verdicts = [];
const claim = (id, ok, text) => { const v = ok === null ? 'INCONCLUSIVE' : ok ? 'PASS' : 'FAIL'; verdicts.push(v); log('§ASKCARD_' + id + ' ' + v + ' ' + text); };

(async () => {
  // The live Terminal opens split (_meta.db + _geo.db beside _extracted.db; scene.js §DB_SPLIT_DETECT). Those two are not in the repo: link them beside the served name for the run.
  const links = [], base = liveBase();
  let site = '', versioned = true, srv = null, url = '';
  if (base) { const v = await liveVersion(base, 'viewer'); log(v.line); site = ' site=live cache=' + v.cache + ' commit=' + v.sha; versioned = v.ok; url = await tileUrl(base, 'Terminal'); }
  else for (const n of ['Terminal_extracted.db', 'Terminal_meta.db', 'Terminal_geo.db']) {
    const to = path.join(ROOT, 'buildings', n);
    if (!fs.existsSync(to)) { fs.symlinkSync(path.join(BLD_DIR, n), to); links.push(to); }
  }
  if (!base) { srv = await serveBuilding(path.join(BLD_DIR, 'Terminal_extracted.db'), { root: ROOT, log }); url = srv.page('viewer/viewer.html', 'ghost=1'); }
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'askcard-'));
  // GPU=real (default): the machine's card through EGL, headless — Terminal does not finish streaming in software GL in useful time. GPU=sw where there is no card.
  const real = (process.env.GPU || 'real') === 'real';
  const env = Object.assign({}, process.env, real ? { __EGL_VENDOR_LIBRARY_FILENAMES: '/usr/share/glvnd/egl_vendor.d/10_nvidia.json' } : {}); delete env.DBUS_SESSION_BUS_ADDRESS;
  const browser = await puppeteer.launch({ headless: true, userDataDir: profile, protocolTimeout: LOAD_MS, env,
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/google-chrome',
    args: ['--no-sandbox', '--window-size=1600,800'].concat(real ? ['--use-angle=gl-egl', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']) });
  try {
    const page = await browser.newPage(); await page.setViewport({ width: 1600, height: 700 });
    page.on('console', m => raw('[con] ' + m.text())); page.on('pageerror', e => raw('[pageerror] ' + e.message));
    log('§ASKCARD_ENV root=' + ROOT + ' viewport=1600x700 log=' + LOG);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await page.waitForFunction(() => { const A = window.APP; return A && A.db && A.activeBuilding && A.buildingsRendered && A.buildingsRendered.has(A.activeBuilding) && !A.streaming; }, { timeout: LOAD_MS, polling: 1000 });
    // F2 — record every text the status line takes, then press F as the user does
    await page.evaluate(() => { const s = window.APP.status; window.__st = []; new MutationObserver(() => window.__st.push(s.textContent)).observe(s, { childList: true, characterData: true, subtree: true }); });
    await page.keyboard.press('f');
    await page.waitForFunction(() => { const b = document.getElementById('find-mode-ask'); return b && b.offsetParent !== null; }, { timeout: 120000 });
    await new Promise(r => setTimeout(r, 1000));
    const st = await page.evaluate(() => ({ now: window.APP.status.textContent, seen: window.__st.slice() }));
    const showed = st.seen.some(t => /Loading Find/.test(t));
    claim('F2', showed ? !/Loading Find/.test(st.now) : null, 'findOpen=true showedLoading=' + showed + ' statusAfter=' + JSON.stringify(st.now));

    await page.click('#find-mode-ask');
    const run = async (typed, want) => {
      const n = await page.evaluate(() => window.APP.askAnswers.length);
      await page.evaluate((t) => { const el = document.getElementById('find-name'); el.value = t; el.dispatchEvent(new Event('input', { bubbles: true })); }, typed);
      await page.waitForFunction((w) => { const r = document.querySelector('#find-ask-catalog .ask-q'); return r && new RegExp(w, 'i').test(r.textContent); }, { timeout: 180000, polling: 200 }, want);
      const top = await page.evaluate(() => document.querySelector('#find-ask-catalog .ask-q').textContent);
      if (top.charAt(0) !== '\u21B5') throw new Error('typed "' + typed + '": the question cannot be run here: ' + top);
      await page.click('#find-ask-catalog .ask-q');
      await page.waitForFunction((k) => window.APP.askAnswers.length > k, { timeout: 600000, polling: 300 }, n);
      await new Promise(r => setTimeout(r, 1500));
      // visible height of the newest card = its box cut by every clipping ancestor and the window
      return page.evaluate(() => {
        const cards = document.querySelectorAll('.ask-card'), c = cards[cards.length - 1], box = c.getBoundingClientRect(), list = document.getElementById('find-ask-answers');
        let top = Math.max(box.top, 0), bot = Math.min(box.bottom, window.innerHeight);
        for (let p = c.parentElement; p && p !== document.body; p = p.parentElement) {
          if (getComputedStyle(p).overflowY === 'visible') continue;
          const r = p.getBoundingClientRect(); top = Math.max(top, r.top); bot = Math.min(bot, r.bottom);
        }
        const a = window.APP.askAnswers[window.APP.askAnswers.length - 1];
        return { id: a.id, cards: cards.length, h: Math.round(box.height), visible: Math.max(0, Math.round(bot - top)), scrollTop: Math.round(list.scrollTop), listH: list.clientHeight, listContent: list.scrollHeight, summary: a.summary };
      });
    };
    const seen = [];
    for (const [typed, want] of [['cost material MEP', 'materials.*MEP'], ['clash ARC MEP', 'clashes'], ['exit', 'exit']]) {
      const r = await run(typed, want); seen.push(r);
      claim('F1', r.visible >= Math.min(r.h, r.listH) - 1, 'typed="' + typed + '" id=' + r.id + ' card=' + r.cards + ' cardH=' + r.h + ' visibleH=' + r.visible + ' listScrollTop=' + r.scrollTop + ' listH=' + r.listH + ' listContent=' + r.listContent);
    }
    if (base) {   // the sheet's rows: each card must answer with its figure, not only appear
      const got = await page.evaluate(() => window.APP.askAnswers.map(a => ({ id: a.id, verdict: a.verdict, value: a.value, summary: a.summary })));
      const ok = (a) => !!a && a.verdict === 'OK' && !!a.value;
      const ROWS = [['V2', 'cost_total', (a) => ok(a) && a.value.total > 0], ['V3', 'clash_pair', (a) => ok(a) && Number.isInteger(a.value.meshClashes !== undefined ? a.value.meshClashes : a.value.bboxOverlaps)],
        ['V4', 'exit_path', (a) => ok(a) && a.value.walkM > 0 && Number.isInteger(a.value.doors)]];
      for (const [row, id, has] of ROWS) {
        const a = got.filter(x => x.id === id).pop();
        claim('ROW_' + row, !!a && has(a), 'id=' + id + ' verdict=' + (a ? a.verdict : 'no-card') + ' summary=' + JSON.stringify(a ? a.summary : ''));
        claim('ROW_' + row + '_RED', !has(a ? Object.assign({}, a, { value: {} }) : a), 'a card with no figure is refused');
      }
    }
    // F1-keep — the user scrolls back to the top; a new suggestion list redraws the cards; the scroll must stay
    const over = await page.evaluate(() => { const l = document.getElementById('find-ask-answers'); l.scrollTop = 0; return l.scrollHeight - l.clientHeight; });
    await page.evaluate(() => { const el = document.getElementById('find-name'); el.value = 'count'; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForFunction(() => { const r = document.querySelector('#find-ask-catalog .ask-q'); return r && /count/i.test(r.textContent); }, { timeout: 180000, polling: 200 });
    await new Promise(r => setTimeout(r, 1500));
    const kept = await page.evaluate(() => document.getElementById('find-ask-answers').scrollTop);
    claim('F1_KEEP', over > 0 ? kept === 0 : null, 'overflowPx=' + over + ' userScrollTop=0 afterRedraw=' + kept);
    // F3 — no node of any card wider than itself or than the card
    const f3 = await page.evaluate(() => {
      let worst = 0, n = 0;
      document.querySelectorAll('.ask-card').forEach(c => { const right = c.getBoundingClientRect().right; [c].concat(Array.from(c.querySelectorAll('*'))).forEach(e => {
        n++; worst = Math.max(worst, e.scrollWidth - e.clientWidth);
        const rg = document.createRange(); rg.selectNodeContents(e); Array.from(rg.getClientRects()).forEach(r => { worst = Math.max(worst, Math.round(r.right - right)); }); }); });
      const x = window.APP.askAnswers.filter(a => a.id === 'exit_path')[0];
      const word = x ? x.summary.split(/\s+/).sort((a, b) => b.length - a.length)[0] : '';
      const l = document.getElementById('find-ask-answers');
      return { worst, n, word, listOverflowX: l.scrollWidth - l.clientWidth };
    });
    claim('F3', f3.word.length >= 40 ? f3.worst <= 0 && f3.listOverflowX <= 0 : null, 'nodes=' + f3.n + ' longestWordLen=' + f3.word.length + ' cutOffPx=' + f3.worst + ' listOverflowX=' + f3.listOverflowX + ' word=' + f3.word);
  } catch (e) {
    claim('RUN', false, 'threw: ' + (e && e.message));
  } finally {
    links.forEach(f => fs.unlinkSync(f));
    await browser.close(); if (srv) await srv.close(); fs.rmSync(profile, { recursive: true, force: true });
    const fail = verdicts.filter(v => v === 'FAIL').length, inc = verdicts.filter(v => v === 'INCONCLUSIVE').length, pass = verdicts.length - fail - inc;
    const v = fail ? 'FAIL' : (inc || !pass || !versioned) ? 'INCONCLUSIVE' : 'PASS';
    log('§WITNESS_ASK_CARDS verdict=' + v + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + inc + site);
    process.exitCode = fail ? 1 : v === 'PASS' ? 0 : 2;
  }
})();
