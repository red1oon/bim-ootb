#!/usr/bin/env node
// ⚠ DO NOT REMOVE — Scope: the ONE take of the film "Whole-life carbon (6D)" (prompts/FILM_6D_CARBON.md storyboard beats 4–7, 9–15). READ <out>/take.log AFTER EVERY RUN.
// Records the REAL boq_charts.html 6D tab (served from a frozen worktree of the feature branch) on Duplex, headless Chromium, CPU (--disable-gpu), 1920x1080 viewport
// with html zoom 1.5 (a 1280-wide layout, crisp), recorded at 1920x1080. Logs node-clock seconds for: the magenta sync marker (on/off), each beat's picture-ready moment (§FILM_BEAT n), the zoom target of a beat
// (§FILM_RECT n x y w h, frame px), every request that is not the local server (§FILM_REQUESTS outside=N — T1), the page's § lines.
// Issues it proves or disproves: the pack line, the refusal, the results, each table, the drill-down and the export are REAL page states (each waited for, not timed),
// and nothing left the machine during the take.
// usage: SERVE=http://127.0.0.1:8461 OEBD_CSV=<csv> BAD_CSV=<one-byte-changed copy> node take_6d.js <outDir>
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || '/home/red1/bim-ootb/tests/node_modules/playwright');
const OUT = path.resolve(process.argv[2]); fs.mkdirSync(OUT, { recursive: true });
const SERVE = process.env.SERVE || 'http://127.0.0.1:8461';
const LOG = fs.openSync(path.join(OUT, 'take.log'), 'w'); const T0 = Date.now(); const lines = [];
const now = () => (Date.now() - T0) / 1000;
function log(text, extra) { const l = Object.assign({ t: +now().toFixed(3), text }, extra || {}); lines.push(l); fs.writeSync(LOG, l.t.toFixed(3) + ' ' + text + '\n'); console.log(l.t.toFixed(3) + ' ' + text); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let B = null;
(async () => {
  const b = B = await chromium.launch({ headless: true, args: ['--disable-gpu', '--enable-precise-memory-info'] });
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, recordVideo: { dir: OUT, size: { width: 1920, height: 1080 } }, acceptDownloads: true });
  const p = await ctx.newPage(); const vid = p.video();
  let outside = 0, local = 0;
  p.on('request', r => { const u = r.url(); if (u.startsWith(SERVE) || u.startsWith('data:') || u.startsWith('blob:')) local++; else { outside++; log('§FILM_REQUEST_OUTSIDE ' + u); } });
  p.on('console', m => { const t = m.text(); if (/^§(CARBON_PACK|6D_|DB_INIT|CHARTS_DB_SOURCE)/.test(t)) log('PAGE ' + t.slice(0, 400)); });
  p.on('pageerror', e => log('PAGEERROR ' + e.message));
  await p.goto(SERVE + '/viewer/boq_charts.html?db=../bld/Duplex_extracted.db', { waitUntil: 'load' });
  await p.waitForSelector('#charts canvas', { timeout: 60000 }); await p.waitForSelector('#c6d-file', { timeout: 30000 }); await sleep(1500);
  // sync marker
  await p.evaluate(() => { const d = document.createElement('div'); d.id = 'filmMark'; d.style.cssText = 'position:fixed;left:0;top:0;width:40px;height:40px;background:#ff00ff;z-index:99999'; document.body.appendChild(d); });
  log('§FILM_MARK on'); await sleep(1000); await p.evaluate(() => document.getElementById('filmMark').remove()); log('§FILM_MARK off');
  await p.addStyleTag({ content: 'html{zoom:1.5}' });   // a 1280-wide layout drawn crisp at 1920x1080; getBoundingClientRect then gives FRAME pixels (standardized CSS zoom)
  const rect = async (n, sel) => { const r = await p.evaluate((s) => { const e = typeof s === 'string' ? document.querySelector(s) : null; if (!e) return null; const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; }, sel); if (r) log(`§FILM_RECT ${n} ${r.map(v => v.toFixed(1)).join(' ')}`); else log(`§FILM_RECT ${n} MISSING ${sel}`); };
  const center = (sel) => p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'smooth' }), sel);
  const HOLD = 6200;
  // beat 4: the cost charts, then the 6D button
  await p.evaluate(() => window.scrollTo(0, 0)); log('§FILM_BEAT 4 ready'); await sleep(2200);
  await p.click('button[data-trl-title="ui_tt_6d"]'); await sleep(HOLD - 2200);
  // beat 5: the pack line
  await center('#c6d-file'); await sleep(900); await rect(5, '#carbon6d .chart-box > div'); log('§FILM_BEAT 5 ready'); await sleep(HOLD);
  // beat 6: a one-byte-changed copy -> refused
  const tb = now(); await p.setInputFiles('#c6d-file', process.env.BAD_CSV);
  await p.waitForFunction(() => /refused/.test(document.querySelector('#c6d-status').textContent), null, { timeout: 60000 });
  log('§FILM_REFUSED_TEXT ' + JSON.stringify(await p.textContent('#c6d-status'))); await rect(6, '#c6d-status'); log('§FILM_BEAT 6 ready'); log(`§FILM_COST refuse_ms=${Math.round((now() - tb) * 1000)}`); await sleep(HOLD);
  // beat 7: the official file -> results
  const ta = now(); await p.setInputFiles('#c6d-file', process.env.OEBD_CSV);
  await p.waitForSelector('#c6d-out table', { timeout: 120000 }); log(`§FILM_COST load_and_compute_ms=${Math.round((now() - ta) * 1000)}`);
  await sleep(400); await center('#c6d-out p'); await sleep(900); await rect(7, '#c6d-out p'); log('§FILM_TOTAL_TEXT ' + JSON.stringify(await p.textContent('#c6d-out p'))); log('§FILM_BEAT 7 ready'); await sleep(HOLD);
  // beats 9-11: the stage table; 10 = the D row, 11 = the not-computed rows
  const st = '#c6d-out table:nth-of-type(1)';
  await center(st); await sleep(900); await rect(9, st); log('§FILM_BEAT 9 ready'); await sleep(HOLD);
  await p.evaluate(() => { const rows = [...document.querySelectorAll('#c6d-out table')[0].querySelectorAll('tr')]; const d = rows.find(r => r.cells[0] && r.cells[0].textContent.trim() === 'D'); d.id = 'filmRowD'; const nc = rows.find(r => /not computed/.test(r.textContent)); nc.id = 'filmRowNC'; });
  await rect(10, '#filmRowD'); log('§FILM_ROW_D ' + JSON.stringify(await p.textContent('#filmRowD'))); log('§FILM_BEAT 10 ready'); await sleep(HOLD);
  await rect(11, '#filmRowNC'); log('§FILM_ROW_NC ' + JSON.stringify(await p.textContent('#filmRowNC'))); log('§FILM_BEAT 11 ready'); await sleep(HOLD);
  // beat 12: by material; 13: coverage; 14: drill-down
  await p.evaluate(() => { const t = document.querySelectorAll('#c6d-out table'); t[1].id = 'filmMat'; const h = [...document.querySelectorAll('#c6d-out h2')]; const cov = h.find(x => /Coverage/.test(x.textContent)); cov.nextElementSibling.id = 'filmCov'; });
  await center('#filmMat'); await sleep(900); await rect(12, '#filmMat'); log('§FILM_BEAT 12 ready'); await sleep(HOLD);
  await center('#filmCov'); await sleep(900); await rect(13, '#filmCov'); log('§FILM_BEAT 13 ready'); await sleep(HOLD);
  await p.evaluate(() => { const d = document.querySelector('#c6d-out details'); d.id = 'filmDrill'; });
  await center('#filmDrill'); await sleep(700); await p.click('#filmDrill summary'); await sleep(500); await center('#filmDrill'); await sleep(900);
  await rect(14, '#filmDrill'); log('§FILM_DRILL_ROWS ' + await p.evaluate(() => document.querySelectorAll('#filmDrill tr').length)); log('§FILM_BEAT 14 ready'); await sleep(HOLD);
  // beat 15: the export
  await center('#c6d-export'); await sleep(900); await rect(15, '#carbon6d .chart-box > div:nth-of-type(2)');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#c6d-export')]);
  const saved = path.join(OUT, dl.suggestedFilename()); await dl.saveAs(saved); log(`§FILM_EXPORT file=${dl.suggestedFilename()} bytes=${fs.statSync(saved).size}`); log('§FILM_BEAT 15 ready'); await sleep(HOLD);
  const mem = await p.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null); log(`§FILM_COST heap_mb_after=${mem}`);
  log(`§FILM_REQUESTS outside=${outside} local=${local}`);
  await ctx.close(); const vp = await vid.path(); fs.writeFileSync(path.join(OUT, 'video_path.txt'), vp);
  fs.writeFileSync(path.join(OUT, 'take_lines.json'), JSON.stringify(lines, null, 0)); log('§FILM_TAKE done video=' + vp);
  await b.close(); fs.closeSync(LOG);
})().catch(async e => { log('§FILM_TAKE REJECTED ' + e.message.split('\n')[0]); try { if (B) await B.close(); } catch (_) {} process.exit(1); });
