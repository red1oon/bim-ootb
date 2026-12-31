#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// PROVES: modeller/modeller.html a walk that draws no run says so on the status line and in the Walk ALL summary
// # ⚠ DO NOT REMOVE — W-WALK-NORUNS-SAID, prompts/DISC_WALK_DRAWN_MAINS.md §11. Read the log after every run; exit code is not evidence.
// ISSUE IT EXPOSES: a user walks a discipline on a file with none of the service, sees devices and no pipe, and the screen does not say that no run was drawn (Walk ALL says nothing at all).
// S1 one walk of PLB: fixtures placed, 0 runs, §WALK-MAINS none, and the status says no runs drawn and why.
// S2 Walk ALL: the summary names every discipline that drew none, and none that drew runs (SampleCastle ELEC routes: the control).
// What drew none is read from the model (__dwWalks, __dwChains, §WALK-MAINS lines), never from the status line under test. Nothing placed = INCONCLUSIVE, never PASS.
// Real page, real clicks, headless. Usage: node witness_walk_noruns_said.js [Duplex,SampleCastle]
// Red run: NORUNS_PAGE=<an older modeller.html> serves that page in place of the tree's (git show origin/main:modeller/modeller.html > file).
'use strict';
require('../tools/tool_click');
const http = require('http'), fs = require('fs'), path = require('path');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const ROOT = path.join(__dirname, '..', '..'), TAG = '§W-NORUNS-SAID';
const BLD = (process.argv[2] || 'Duplex,SampleCastle').split(',');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css', '.db': 'application/octet-stream', '.sql': 'text/plain' };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/modeller/modeller.html';
  fs.readFile(p === '/modeller/modeller.html' && process.env.NORUNS_PAGE ? process.env.NORUNS_PAGE : path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
let pass = 0, fail = 0, unjudged = 0;
const chk = (id, ok, d) => { console.log(TAG + ' ' + id + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + d); ok ? pass++ : fail++; };
const skip = (id, d) => { console.log(TAG + ' ' + id + ' INCONCLUSIVE ' + d); unjudged++; };

(async () => {
  await new Promise(r => server.listen(0, r)); const port = server.address().port;
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const errs = [];
  // one fresh browser profile per case: a walk kept from the last case would change what the next one walks
  async function open(key) {
    const ctx = await (br.createBrowserContext ? br.createBrowserContext() : br.createIncognitoBrowserContext());
    const pg = await ctx.newPage(); await pg.setViewport({ width: 1200, height: 850 });
    const lines = []; pg.on('console', m => { const t = m.text(); if (/§(WALK-MAINS|DISC-WALK |DISCWALK-ALL)/.test(t)) lines.push(t); }); pg.on('pageerror', e => errs.push(key + ' ' + String(e).slice(0, 200)));
    await pg.goto('http://localhost:' + port + '/modeller/modeller.html', { waitUntil: 'load', timeout: 120000 });
    await pg.waitForFunction('window.__sceneReady === true && typeof window.discWalk === "function"', { timeout: 120000 });
    await pg.click('#b-open'); await pg.waitForSelector('#m-open-panel .mo-row[data-key="' + key + '"]', { visible: true }); await pg.click('#m-open-panel .mo-row[data-key="' + key + '"]');
    await pg.waitForFunction(k => window.__dwName === k && window.Bonsai.oplog.length > 0 && window.DiscWalker && window.DiscWalker._ready(), { timeout: 600000, polling: 500 }, key);
    await pg.waitForFunction(() => !!document.querySelector('[data-bnode="dw-PLB"] .bn-walk'), { timeout: 120000, polling: 500 });
    await pg.evaluate(() => { window.__stats = []; const s = document.getElementById('stat'); new MutationObserver(() => window.__stats.push(s.textContent)).observe(s, { childList: true, characterData: true, subtree: true }); });
    const press = async sel => { await pg.evaluate(q => { const e = document.querySelector(q); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await pg.click(sel); };
    const model = () => pg.evaluate(() => { const o = {}; Object.keys(window.__dwWalks || {}).forEach(d => { o[d] = { placed: (window.__dwWalks[d] || []).length, runs: ((window.__dwChains || {})[d] || []).length }; }); return { disc: o, stats: window.__stats.slice(), stat: document.getElementById('stat').textContent }; });
    return { pg, ctx, lines, press, model };
  }
  const saidNone = (lines, d) => lines.some(l => new RegExp('§WALK-MAINS disc=' + d + ' .*(none reason=|held=)').test(l));
  for (const key of BLD) {
    // S1
    let c = await open(key);
    await c.press('[data-bnode="dw-PLB"] .bn-walk');
    await c.pg.waitForFunction(() => window.__dwLastDoneDisc === 'PLB', { timeout: 600000, polling: 500 });
    let m = await c.model(); const w = m.disc.PLB || { placed: 0, runs: 0 };
    const line = m.stats.filter(t => t.indexOf('PLB — ') === 0).pop() || '';
    console.log(TAG + ' building=' + key + ' one-walk PLB placed=' + w.placed + ' runs=' + w.runs + ' mainsLine=' + saidNone(c.lines, 'PLB') + ' status=' + JSON.stringify(line));
    if (!w.placed || w.runs || !saidNone(c.lines, 'PLB')) skip('S1 ' + key, 'not the case judged (placed=' + w.placed + ' runs=' + w.runs + ')');
    else chk('S1 ' + key + ' one walk: the status says no run is drawn and why', line.indexOf('no runs drawn') >= 0 && line.indexOf('no main: no sheet held') >= 0, 'placed=' + w.placed + ' runs=0');
    await c.ctx.close();
    // S2
    c = await open(key);
    await c.press('[data-bnode="dw-all"] .bn-walk');
    await c.pg.waitForFunction(() => window.__dwAllDone === true, { timeout: 900000, polling: 500 });
    m = await c.model();
    const all = m.stats.filter(t => t.indexOf('Walk ALL — ') === 0).pop() || '';
    const bare = Object.keys(m.disc).filter(d => m.disc[d].placed && !m.disc[d].runs && saidNone(c.lines, d)).sort(), routed = Object.keys(m.disc).filter(d => m.disc[d].runs).sort();
    console.log(TAG + ' building=' + key + ' walk-all counts=' + JSON.stringify(m.disc) + ' bare=' + bare.join(',') + ' routed=' + routed.join(',') + ' status=' + JSON.stringify(all));
    const named = ((all.match(/no runs drawn for ([A-Z, ]+) · /g) || []).join(' ').match(/\b(ACMV|ELEC|FP|PLB)\b/g) || []).sort();
    if (!bare.length) skip('S2 ' + key, 'no discipline drew none');
    else chk('S2 ' + key + ' Walk ALL names each discipline that drew no run and no other', JSON.stringify(named) === JSON.stringify(bare) && all.indexOf('no main: no sheet held') >= 0, 'bare=' + bare.join(',') + ' named=' + named.join(',') + ' routed=' + (routed.join(',') || 'none'));
    await c.ctx.close();
  }
  chk('S3 no page error', errs.length === 0, 'errors=' + errs.length + (errs[0] ? ' ' + errs[0] : ''));
  const verdict = fail ? 'FAIL' : (unjudged || !pass ? 'INCONCLUSIVE' : 'PASS');
  console.log(TAG + ' pass=' + pass + ' fail=' + fail + ' inconclusive=' + unjudged + ' verdict=' + verdict);
  await br.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log(TAG + ' ERROR ' + (e && e.stack || e) + ' verdict=INCONCLUSIVE'); process.exit(1); });
