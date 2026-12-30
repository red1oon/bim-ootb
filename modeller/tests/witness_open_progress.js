#!/usr/bin/env node
// PROVES: modeller/str_walker_outliner.js the open indicator from the file handed over until the model stands
// PROVES: modeller/ifc_open_worker.js the model reader says its stages
/**
 * # ⚠ DO NOT REMOVE — W-OPEN-PROGRESS (prompts/LargeRVT.md §4k, 2026-12-30). Read the log after every run.
 * ISSUE it proves or disproves: a model being opened left the screen silent (owner, a Revit sample: "silent progress bar moments ... about some 30 secs silence"): the Modeller's
 * model reader said nothing until it was wholly done, and the scene was built after it with no sign. Also his: the Open menu's local row named .db and .ifc and not .rvt.
 * Headless page, the REAL door (Open ▸ "Duplex · ARC.ifc": the same openIfcFile a local .ifc and a converted .rvt go through), sampled every 100 ms for what a person sees.
 *   O1 the indicator is on the screen within 1 s of the click
 *   O2 from then until the model stands (the seed settles) it is shown in EVERY sample: X of N, never hidden in between
 *   O3 it said the reader's stages, a count out of the file's own number of elements, and the building stage with the number of elements the reader kept
 *   O4 it is gone once the model stands, and the model does stand (meshes on the canvas)
 *   O5 its stripe moves by transform (the browser animates that off the page's thread, so it moves while the scene is built)
 *   O6 a file that is no model: the indicator ends, and the page says the file could not be read
 *   O7 the Open menu's local row names .rvt, and the picker takes it
 * RED control: ROOT = a checkout of main before the change (no indicator: O1 fails). USE: node modeller/tests/witness_open_progress.js [ROOT]
 */
'use strict';
require('../tools/tool_click');   // a real click on a tool opens its group first (SPEC_REVIT_LENS §4d)
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..')), T = '§OPEN-PROGRESS-W ';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.png': 'image/png', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.ifc': 'application/x-step', '.data': 'application/octet-stream' };
let pass = 0, fail = 0;
const chk = (n, c, e) => { if (c) pass++; else fail++; console.log(T + (c ? 'PASS ' : 'FAIL ') + n + ' | ' + e); return !!c; };
const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, p); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end('404'); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); }); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); }
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const port = server.address().port;
  const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 600000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await b.newPage(); await p.setViewport({ width: 1280, height: 860 });
    const lines = []; p.on('console', m => { const t = m.text(); if (/§OPEN_PROGRESS|§IFC-OPEN|§WALK-AFTER-SEED|§TOAST/.test(t)) lines.push(t); });
    const errs = []; p.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await p.goto('http://127.0.0.1:' + port + '/modeller/modeller.html', { waitUntil: 'load', timeout: 180000 });
    await p.waitForFunction(() => window.__sceneReady && window.STRWalkerOutliner, { timeout: 120000 }); await sleep(1500);
    await p.evaluate(() => { window.__s = []; window.__t0 = 0; window.__iv = setInterval(() => { if (!window.__t0) return; const e = document.getElementById('open-progress'), on = !!e && e.style.display !== 'none', f = e && e.querySelector('.open-progress-fill');
      let n = 0; try { n = window.Bonsai.group().children.filter(o => o.isMesh && o.visible).length; } catch (x) { }
      window.__s.push({ s: (performance.now() - window.__t0) / 1000, on, text: on ? e.querySelector('.open-progress-text').textContent : '', anim: on && f ? getComputedStyle(f).animationName : '', n }); }, 100); });
    // O7 first: the menu row and the picker (the menu is the door used below too)
    await p.click('#b-open'); await sleep(400);
    const row = await p.evaluate(() => { const d = document.querySelector('.mo-row[data-key="__local"]'); return d ? d.textContent.trim() : null; });
    await p.evaluate(() => { window.__t0 = performance.now(); }); await p.click('.mo-row[data-ifc="Duplex-IFC"]');
    const t0 = Date.now(); let settled = false;
    while (Date.now() - t0 < 240000 && !settled) { await sleep(250); settled = lines.some(l => /§WALK-AFTER-SEED seed settled/.test(l)); }
    await sleep(2500);
    const S = await p.evaluate(() => window.__s.slice()), first = S.findIndex(x => x.on), lastOn = S.map(x => x.on).lastIndexOf(true), span = first >= 0 ? S.slice(first, lastOn + 1) : [], shown = span.filter(x => x.on).length;
    const texts = [...new Set(span.map(x => x.text.replace(/ · \d+ s$/, '')))], counts = texts.map(x => (/shaping the elements: (\d+) of (\d+)/.exec(x) || [])[1]).filter(Boolean).map(Number), kept = +((/§IFC-OPEN-X .*kept=(\d+)/.exec(lines.join('\n')) || [])[1] || -1);
    const after = S.slice(lastOn + 1), meshes = S.length ? S[S.length - 1].n : 0, hid = lines.find(l => /§OPEN_PROGRESS hidden/.test(l)) || '';
    console.log(T + 'NOTE samples=' + S.length + ' shown from ' + (first >= 0 ? S[first].s.toFixed(2) : '-') + ' s to ' + (lastOn >= 0 ? S[lastOn].s.toFixed(2) : '-') + ' s; texts=' + JSON.stringify(texts).slice(0, 700));
    if (!chk('O1 the indicator is on the screen within 1 s of the click', first >= 0 && S[first].s <= 1.0, first >= 0 ? 'first shown at ' + S[first].s.toFixed(2) + ' s' : 'never shown (' + S.length + ' samples); settled=' + settled)) throw new Error('no indicator');
    chk('O2 it is shown in every sample from then until the model stands', settled && span.length >= 10 && shown === span.length, shown + ' of ' + span.length + ' samples shown; seed settled=' + settled);
    // the stages and counts are read from the indicator's own closing line (every stage it showed, how many counts, the first and the last): a page busy building is sampled too rarely to see each
    const stg = (() => { try { return JSON.parse((/stages=(\[.*\])\s*$/.exec(hid) || [])[1] || '[]'); } catch (e) { return []; } })(), cnt = /counted=(\d+)(?: from=(\d+) to=(\d+) of=(\d+))?/.exec(hid) || [], total = +((/§IFC-OPEN-X .*?elements=(\d+)/.exec(lines.join('\n')) || [])[1] || -1);
    chk('O3 it said the reader\'s stages, a count of the file\'s own elements, and the building stage with the reader\'s kept count', stg.some(x => /starting the model reader/.test(x)) && stg.some(x => /reading the file/.test(x)) && stg.some(x => /shaping the elements: n of N/.test(x)) && +cnt[1] >= 1 && +cnt[3] >= +cnt[2] && +cnt[3] <= +cnt[4] && +cnt[4] === total && kept > 0 && stg.some(x => x.indexOf('building the model on the canvas (' + kept + ' elements)') >= 0) ,
      'stages=' + stg.length + ' ' + JSON.stringify(stg.map(x => x.replace(/^Model \([^)]*\): /, ''))) + ' counts shown=' + cnt[1] + ' from ' + cnt[2] + ' to ' + cnt[3] + ' of ' + cnt[4] + ' (the file holds ' + total + '; a small model is shaped inside one 250 ms step, a rising count is measured on a large one) kept=' + kept);
    chk('O4 it is gone once the model stands, and the model stands', after.length >= 5 && after.every(x => !x.on) && meshes > 50 && /why=seed:/.test(hid), 'samples after=' + after.length + ' any shown=' + after.some(x => x.on) + ' meshes=' + meshes + ' line=' + JSON.stringify(hid.replace(/^.*§OPEN_PROGRESS /, '').slice(0, 120)));
    const kf = await p.evaluate(() => { for (const sh of document.styleSheets) { try { for (const r of sh.cssRules) if (r.type === 7 && r.name === 'openStripe') return r.cssText; } catch (e) { } } return null; });
    chk('O5 while no count is known its stripe is animated, by transform', span.some(x => x.anim === 'openStripe') && /transform/.test(kf || '') && !/margin/.test(kf || ''), 'animated samples=' + span.filter(x => x.anim === 'openStripe').length + ' keyframes=' + JSON.stringify(kf));
    // O6 a file that is no model
    const m6 = lines.length; await p.evaluate(() => { window.__s.length = 0; window.__t0 = performance.now(); window.STRWalkerOutliner._openIfcFile(new File(['this is not a model'], 'broken.ifc', { type: 'application/x-step' })); });
    let end6 = false; const t6 = Date.now(); while (Date.now() - t6 < 60000 && !end6) { await sleep(250); end6 = lines.slice(m6).some(l => /§OPEN_PROGRESS hidden/.test(l)); } await sleep(800);
    const S6 = await p.evaluate(() => window.__s.slice()), l6 = lines.slice(m6);
    chk('O6 a file that is no model: the indicator was shown, it ended, and the page said the file could not be read', S6.some(x => x.on) && end6 && S6.length && !S6[S6.length - 1].on && l6.some(l => /§OPEN_PROGRESS hidden why=(reader-error|worker-error|open-fail|build-fail|seed:)/.test(l)) && l6.some(l => /§TOAST kind=error .*could not be read|§IFC-OPEN-ERROR|§IFC-OPEN-WORKER-ERROR/.test(l)),
      'shown=' + S6.some(x => x.on) + ' ended=' + end6 + ' lines=' + JSON.stringify(l6.map(l => l.replace(/^.*?§/, '§').slice(0, 90)).slice(0, 5)));
    const acc = await p.evaluate(() => { const r = /fileInp\.accept = '([^']*)' \+ \(_rvtOn \? '([^']*)'/.exec(document.documentElement.innerHTML); return r ? r[1] + r[2] : null; });
    chk('O7 the Open menu\'s local row names .rvt, and the picker takes it', /Open local \.db \/ \.ifc \/ \.rvt…$/.test(row || '') && /\.rvt/.test(acc || ''), 'row=' + JSON.stringify(row) + ' picker accept=' + JSON.stringify(acc));
    if (errs.length) chk('no page error', false, JSON.stringify(errs.slice(0, 3)));
  } catch (e) { if (!/no indicator/.test(String(e))) { fail++; console.log(T + 'FAIL ERROR | ' + String(e && e.stack || e).slice(0, 600).replace(/\n/g, ' ')); } }
  finally { await b.close().catch(() => {}); server.close(); }
  console.log(T + 'RESULT pass=' + pass + ' fail=' + fail + ' root=' + ROOT + ' verdict=' + (fail ? 'FAIL' : pass ? 'PASS' : 'INCONCLUSIVE'));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log(T + 'RESULT pass=0 fail=1 verdict=FAIL ' + String(e && e.message || e)); process.exit(1); });
