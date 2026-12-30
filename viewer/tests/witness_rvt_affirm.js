#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-AFFIRM (spec bim-compiler prompts/RVT_AFFIRMATION_BOX.md §4). Read the § log after EVERY run; the exit code alone is not evidence. Data level only: DOM state, storage, call counts. Software GL.
// ISSUE IT EXPOSES: does the licensed-Revit-user affirmation really GATE every .rvt route (Viewer open; Modeller open and Save back), exactly once per browser storage, and FAIL CLOSED?
//   V1d the text is readable: a statement and four short points (bim-ootb prompts/RVT_LANE_LOG.md §RVT-AFFIRM-COMPACT)
//   V1 fresh storage: the box shows (role=dialog, aria-modal, focus inside) and NO .rvt byte is read and no open starts   V2 Cancel: nothing stored, open refused, still no byte read
//   V3 Affirm: stored with the current text hash, the open starts; a second call shows NO box (§RVT_AFFIRM state=already)   V4 a changed text hash re-asks; Esc declines   V5 clearing storage (the cache) brings the box back
//   M1 Modeller open: one affirmation (same origin) covers it   M2 Modeller Save back on fresh storage: box, Cancel -> reason affirm_declined   S1 static: no IFC / other route calls the gate
// BREAK=skip (gate bypassed) | nostore (nothing persisted) | runanyway (Cancel still lets the open run) — each MUST exit 1. INCONCLUSIVE (exit 2) when the pages never became ready. Env: PORT, ROOT.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), puppeteer = require(process.env.PUPPETEER || (require('os').homedir() + '/bim-compiler/node_modules/puppeteer'));
const ROOT = path.resolve(process.env.ROOT || path.join(__dirname, '..', '..')), BREAK = process.env.BREAK || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, path.normalize(u)); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let judged = 0, fails = 0;
const say = s => console.log(s), chk = (id, what, ok, d) => { judged++; if (!ok) fails++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + what + (d !== undefined ? ' | ' + JSON.stringify(d) : '')); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port;
  const br = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await br.createBrowserContext ? await br.createBrowserContext() : br.defaultBrowserContext();
  const logs = []; const mk = async url => { const p = await ctx.newPage(); await p.setBypassServiceWorker(true); p.on('console', m => { const t = m.text(); if (/§RVT/.test(t)) logs.push(t); }); p.on('pageerror', e => logs.push('PAGEERROR ' + e.message)); await p.goto(url, { waitUntil: 'load', timeout: 120000 }); return p; };
  const n = re => logs.filter(l => re.test(l)).length;
  const fake = () => { window.__reads = 0; const f = new File([new Uint8Array(64)], 'poc.rvt'); ['arrayBuffer', 'slice', 'stream', 'text'].forEach(k => { const o = f[k].bind(f); Object.defineProperty(f, k, { value: function () { window.__reads++; return o.apply(null, arguments); } }); }); window.__f = f; };
  const box = p => p.evaluate(() => { const o = document.getElementById('rvt-affirm'); return o ? { dlg: o.getAttribute('role') === 'dialog', modal: o.getAttribute('aria-modal') === 'true', inside: o.contains(document.activeElement), no: document.activeElement && document.activeElement.id } : null; });
  const key = p => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('bimootb_rvt_affirm_v1') || 'null'); } catch (e) { return 'bad'; } });
  try {
    // ── Viewer
    const v = await mk(base + '/viewer/viewer.html?rvt=1'); await v.waitForFunction(() => window.APP && window.APP._openRvtFiles, { timeout: 120000 });
    await v.evaluate(() => { try { localStorage.removeItem('bimootb_rvt_affirm_v1'); } catch (e) { } });
    await v.evaluate(fake);
    if (BREAK) { await v.addScriptTag({ url: '/common/rvt_affirm.js' }); await v.evaluate(b => { const real = window.RvtAffirm.ensure; if (b === 'skip') window.RvtAffirm.ensure = () => Promise.resolve({ ok: true, shown: false }); if (b === 'runanyway') window.RvtAffirm.ensure = c => real(c).then(() => ({ ok: true, shown: true })); if (b === 'nostore') { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, val) { if (k === 'bimootb_rvt_affirm_v1') return; return s.apply(this, arguments); }; } }, BREAK); }
    await v.evaluate(() => { window.__p = window.APP._openRvtFiles([window.__f]); });
    await sleep(2500);
    const b1 = await box(v);
    chk('V1a', 'fresh storage: the box shows, role=dialog aria-modal, focus inside', !!(b1 && b1.dlg && b1.modal && b1.inside), b1);
    const tx = await v.evaluate(() => { const q = document.getElementById('rvt-affirm-q'), li = [...document.querySelectorAll('#rvt-affirm-points > li')].map(e => e.textContent), T = window.RvtAffirm.TEXT; return { q: q && q.textContent === T.q, li: li.length, same: JSON.stringify(li) === JSON.stringify(T.points), longest: Math.max(0, ...li.map(x => x.length)), qmark: /\?/.test(q ? q.textContent : '?') }; });
    chk('V1d', 'readable (§RVT-AFFIRM-COMPACT): a statement to affirm, not a question; four points as four list items equal to the module text; none over 140 characters (the old box had one paragraph of 329)', tx.q && !tx.qmark && tx.li === 4 && tx.same && tx.longest <= 140, tx);
    chk('V1b', 'before the answer: NO .rvt byte read, NO open started, nothing stored', (await v.evaluate(() => window.__reads)) === 0 && n(/§RVT_OPEN_START/) === 0 && (await key(v)) === null, { reads: await v.evaluate(() => window.__reads), starts: n(/§RVT_OPEN_START/) });
    await v.keyboard.press('Tab'); await v.keyboard.press('Tab'); await v.keyboard.press('Tab');
    chk('V1c', 'Tab stays inside the box (focus trap)', !!((await box(v)) && (await box(v)).inside));
    await v.evaluate(() => document.getElementById('rvt-affirm-no') && document.getElementById('rvt-affirm-no').click()); await sleep(800);
    chk('V2', 'Cancel: box gone, nothing stored, open refused (affirm_declined), still no byte read', (await box(v)) === null && (await key(v)) === null && n(/§RVT_OPEN_REFUSE reason=affirm_declined/) === 1 && (await v.evaluate(() => window.__reads)) === 0 && n(/§RVT_OPEN_START/) === 0, { logs: logs.filter(l => /AFFIRM|OPEN_REFUSE/.test(l)).slice(-3) });
    await v.evaluate(() => { window.__p = window.APP._openRvtFiles([window.__f]); }); await sleep(1500);
    await v.evaluate(() => document.getElementById('rvt-affirm-yes') && document.getElementById('rvt-affirm-yes').click()); await sleep(2500);
    const k = await key(v), th = await v.evaluate(() => window.RvtAffirm.TEXT_HASH);
    chk('V3a', 'Affirm: stored with the current text hash, the open starts', !!(k && k.textHash === th && k.v === 1) && n(/§RVT_OPEN_START/) >= 1, { key: k, starts: n(/§RVT_OPEN_START/) });
    const before = n(/state=affirmed/); await v.evaluate(() => { window.__p = window.APP._openRvtFiles([window.__f]); }); await sleep(2000);
    chk('V3b', 'second call in the same storage: NO box, state=already', (await box(v)) === null && n(/state=already ctx=viewer-open/) >= 1 && n(/state=affirmed/) === before, { already: n(/state=already ctx=viewer-open/) });
    await v.evaluate(() => { const r = JSON.parse(localStorage.getItem('bimootb_rvt_affirm_v1')); r.textHash = 'old'; localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify(r)); window.__p = window.APP._openRvtFiles([window.__f]); }); await sleep(1500);
    const b4 = await box(v); chk('V4a', 'a changed text hash re-asks', !!b4);
    await v.keyboard.press('Escape'); await sleep(600); chk('V4b', 'Esc declines (box gone, not re-stored as affirmed)', (await box(v)) === null && (await key(v)).textHash === 'old');
    await v.evaluate(() => { localStorage.clear(); window.__p = window.APP._openRvtFiles([window.__f]); }); await sleep(1500);
    chk('V5', 'clearing storage (the cache) brings the box back', !!(await box(v)));
    await v.evaluate(() => document.getElementById('rvt-affirm-no').click()); await sleep(500);
    // affirm once more in this context so the Modeller (same origin) is covered by ONE affirmation
    await v.evaluate(() => { window.__p = window.APP._openRvtFiles([window.__f]); }); await sleep(1200); await v.evaluate(() => document.getElementById('rvt-affirm-yes').click()); await sleep(1500);
    // ── Modeller
    const m = await mk(base + '/modeller/modeller.html?rvt=1'); await m.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 120000 });
    await m.evaluate(fake); const mAlready = n(/state=already ctx=modeller-open/);
    await m.evaluate(() => { window.__openRvt(window.__f); }); await sleep(3000);
    chk('M1', 'Modeller open: ONE affirmation (same origin) covers it: no box, state=already', (await box(m)) === null && n(/state=already ctx=modeller-open/) === mAlready + 1);
    await m.evaluate(() => { localStorage.clear(); });
    await m.evaluate(() => window.RvtParams ? 1 : 0); await m.evaluate(() => { window.__sb = window.RvtParams.saveBack({ setStat: t => { window.__stat = t; } }); }); await sleep(2000);
    chk('M2a', 'Modeller Save back on fresh storage: the box shows before anything is written', !!(await box(m)));
    await m.evaluate(() => document.getElementById('rvt-affirm-no').click()); await sleep(1200);
    chk('M2b', 'Cancel: Save back refused with reason affirm_declined, no file written', (await m.evaluate(() => window.__rvtHandback && window.__rvtHandback.reason)) === 'affirm_declined' && n(/§RVT_HANDBACK refused reason=affirm_declined/) === 1);
    // ── static scope: only the .rvt routes call the gate
    const hits = ['viewer', 'modeller', 'common', 'erp'].flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.js') || f.endsWith('.html')).filter(f => /RvtAffirm\.ensure/.test(fs.readFileSync(path.join(ROOT, d, f), 'utf8'))).map(f => d + '/' + f)).sort();
    chk('S1', 'static: only the module itself and the two .rvt routes call the gate (no IFC / other route)', JSON.stringify(hits) === JSON.stringify(['common/rvt_affirm.js', 'modeller/rvt_params.js', 'viewer/rvt_open.js']), hits);
  } catch (e) { say((fails ? 'ABORT (after recorded failures) ' : 'INCONCLUSIVE ') + e.message.slice(0, 200)); say('§W_RVT_AFFIRM_VERDICT ' + (fails ? 'FAIL' : 'INCONCLUSIVE') + ' judged=' + judged + ' fails=' + fails + ' break=' + (BREAK || 'none')); await br.close(); server.close(); process.exit(fails ? 1 : 2); }
  say('§W_RVT_AFFIRM_VERDICT ' + (judged === 0 ? 'INCONCLUSIVE' : fails ? 'FAIL' : 'PASS') + ' judged=' + judged + ' fails=' + fails + ' break=' + (BREAK || 'none'));
  await br.close(); server.close(); process.exit(judged === 0 ? 2 : fails ? 1 : 0);
})();
