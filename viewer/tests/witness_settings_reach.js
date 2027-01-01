#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-SETTINGS-REACH (prompts/SPEC_VIEWER_SETTINGS_REACH.md). READ THE LOG (viewer/tests/logs/witness_settings_reach.log); an exit code is not evidence.
// PROVES: viewer/panels.js A.createPanel, viewer/panels.js A._placePanel, viewer/scene.js _escPanel, viewer/scene.js _focusPanel, viewer/scene.js _markPanelUsed, viewer/scene.js A._applyPendingPatch
// PROVES: viewer/scene.js A._loadPrebake, viewer/scene.js A._lightFieldByBuilding, viewer/navigate_controls.js Escape on a phone only, viewer/streaming.js no sidecar for a local file
// ISSUE it proves or disproves: "a person cannot reach the last entries of Settings or of the rate editor, the menu covers › ERP, Escape leaves both panels standing and closes what it should not,
//   and a local building file logs a console error for each file it cannot have".
// Method: the real page in headless Chromium at 1600 x 900, the public Duplex, real keys, clicks and wheel. What there is to reach is counted from the page, never from a list here.
//   R1 Settings: each section opened by a click; every entry comes into sight and is what a click at its middle meets; the rate pack is reached by the wheel and opened by a click     R2 the same for the rate editor
//   R3 menu open: › ERP, and every entry of Find, is met by a click at its middle; so is Settings when it stands in the first column
//   R4 Find, Settings, editor and menu open: each Escape closes one, the last used first; Settings opened again over the editor goes first     R5 Escape in a field of the editor closes the editor only
//   R6 a building file opened through the page's own Open: no console error names import://, the model is drawn whole; any other error is printed, not judged
//   R7 a phone (412 x 823): Settings stands in the window, every entry is reached, one scroller and not two
// Red controls, every run, each MUST fail its row: noscroll (R1) · oldcolumn (R3) · deaf (R4) · findtoo (R4) · asks (R6).     BEFORE=<git ref> runs the rows on that ref's viewer files: on 50d80932f R1 to R4 and R6 are red, R5 is not reached (the editor lies over the menu).
// INCONCLUSIVE, never PASS: no Duplex, a page never ready, a row that met nothing to judge, a control that could not be put in. Env: BUILDINGS_DIR · LOAD_MS · ONLY=R1,noscroll
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const P = require('../../witness_kit/paths.js'), { serveBuilding } = require('../../witness_kit/serve.js'), { noDrawing } = require('../../witness_kit/no_drawing.js');
const ROOT = path.join(__dirname, '..', '..'), LOGD = path.join(__dirname, 'logs'); fs.mkdirSync(LOGD, { recursive: true });
const BEFORE = process.env.BEFORE || '', LOGF = path.join(LOGD, 'witness_settings_reach' + (BEFORE ? '_before' : '') + '.log'); fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); }, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), LOAD_MS = +(process.env.LOAD_MS || 120000);
let pass = 0, fail = 0, unsure = 0;
const end = (v) => { say('§W_SETTINGS_REACH pass=' + pass + ' fail=' + fail + ' unsure=' + unsure + ' load=' + fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0] + (BEFORE ? ' before=' + BEFORE : '') + ' verdict=' + v); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2); };
const BREAKS = {   // file, text, its replacement, the row that must fail
  noscroll: ['panels.js', "if (opts.scroll) opts.content.classList.add('bim-panel-scroll');", '', 'R1'],
  oldcolumn: ['panels.js', 'opts.right != null ? opts.right : 70;', 'opts.right != null ? opts.right : 12;', 'R3'],
  deaf: ['scene.js', 'var _top = _escPanel(e.target);', 'var _top = null;', 'R4'],
  findtoo: ['navigate_controls.js', "window._isMobile && e.key === 'Escape'", "e.key === 'Escape'", 'R4'],
  asks: ['scene.js', "if (url.startsWith('import://')) { console.log('[S203] §PATCH_NONE", "if (false) { console.log('[S203] §PATCH_NONE", 'R6'] };
const PHONE = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36' };

const ready = (p) => p.waitForFunction(() => { const A = window.APP; return !!(A && A.db && A.guidMap && Object.keys(A.guidMap).length && A.streaming === false && window._mainPillActions && window._openSettingsPanel); }, null, { timeout: LOAD_MS, polling: 500 }).then(() => true, () => false);
/** One page on the Duplex. fn(h) judges; h.ok(label, bool, detail). */
async function session(browser, db, name, o, fn) {
  const brk = BREAKS[o.brk], h = { failed: [], judged: 0, cons: [], errs: [], ok(label, v, detail) { h.judged++; if (!v) h.failed.push(label);
    if (!brk) { if (v) pass++; else fail++; say('  ' + (v ? 'PASS' : 'FAIL') + ' ' + name + ' ' + label + (detail ? ' — ' + detail : '')); } return v; } };
  const srv = await serveBuilding(db, { log: () => {} }), ctx = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, o.phone ? PHONE : { viewport: { width: 1600, height: 900 } })), p = h.page = await ctx.newPage();
  p.on('console', (m) => { h.cons.push(m.text()); if (m.type() === 'error') h.errs.push(m.text()); }); p.on('pageerror', (e) => h.errs.push('[pageerror] ' + e.message));
  try {
    if (BEFORE) await p.route((u) => /\/viewer\/[^/]+\.(js|html)$/.test(u.pathname), (r) => { const f = new URL(r.request().url()).pathname.slice(1); let b; try { b = cp.execFileSync('git', ['show', BEFORE + ':' + f], { cwd: ROOT, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return r.continue(); }
      r.fulfill({ contentType: f.endsWith('.html') ? 'text/html' : 'text/javascript', body: b }); });
    if (brk) { const src = fs.readFileSync(path.join(ROOT, 'viewer', brk[0]), 'utf8'); if (src.split(brk[1]).length !== 2) { h.cannot = 'the broken text is not in ' + brk[0] + ' once'; return h; }
      await p.route((u) => u.pathname.endsWith('/viewer/' + brk[0]), (r) => { h.put = true; r.fulfill({ contentType: 'text/javascript', body: src.replace(brk[1], () => brk[2]) }); }); }
    await p.addInitScript(() => { window.showOpenFilePicker = undefined; });   // a headless browser cancels the native dialog: the page then uses its own file input
    await noDrawing(p); await p.goto(srv.page('viewer/viewer.html'), { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (!await ready(p)) { h.cannot = 'the page was not ready in ' + LOAD_MS + ' ms'; return h; }
    await sleep(1500); await fn(h); if (brk && !h.put) h.cannot = 'the broken file was never asked for';
  } catch (e) { h.cannot = String(e && e.message).split('\n')[0]; } finally { await ctx.close(); await srv.close(); }
  return h;
}

// ── the person's hands and eyes ──
/** Everything in a panel that takes a click or a key and is not folded away; each marked data-w-e. {n, heads} */
const entries = (p, sel) => p.evaluate((sel) => { const box = document.querySelector(sel), cur = (e) => getComputedStyle(e).cursor === 'pointer'; box.querySelectorAll('[data-w-e]').forEach((e) => e.removeAttribute('data-w-e'));
  const folded = (e) => { for (let a = e.parentElement; a && a !== box; a = a.parentElement) if (a.clientHeight === 0 && getComputedStyle(a).overflowY !== 'visible') return true; return !e.offsetHeight || !e.offsetWidth; };
  const all = Array.from(box.querySelectorAll('*')).filter((e) => (/^(INPUT|BUTTON|SELECT)$/.test(e.tagName) || (cur(e) && !cur(e.parentElement))) && !folded(e)); all.forEach((e, i) => e.setAttribute('data-w-e', i));
  return { n: all.length, heads: all.filter((e) => /^\s*▶/.test(e.textContent)).map((e) => e.textContent.trim()) }; }, sel);
/** Brings each entry into sight as the browser does for a focused one, and asks what a click at its middle would meet. Returns the ones not met. */
const unmet = (p, sel) => p.evaluate(async (sel) => { const bad = []; for (const e of document.querySelectorAll(sel + ' [data-w-e]')) { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, t = document.elementFromPoint(x, y);
  if (!(r.top >= 0 && r.bottom <= innerHeight && t && (e === t || e.contains(t)))) bad.push((e.textContent.trim() || e.title || e.tagName).slice(0, 30) + ' at ' + Math.round(x) + ',' + Math.round(y)); } return bad; }, sel);
/** Opens each section of a panel by a click on its heading (one that folds an open section is clicked back). */
async function openSections(p, sel) { const seen = (await entries(p, sel)).heads;
  for (const t of seen) { const n = (await entries(p, sel)).n, l = p.locator(sel + ' [data-w-e]').filter({ hasText: new RegExp('^\\s*▶\\s*' + t.replace('▶', '').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$') }).first(); for (let i = 0; i < 2; i++) { await l.click({ timeout: 5000 }).catch(() => {}); await sleep(450); if ((await entries(p, sel)).n > n) break; } } return seen; }
const shown = (p) => p.evaluate(() => { const v = (e) => !!e && getComputedStyle(e).display !== 'none' && e.offsetWidth > 0, o = []; if (v(document.getElementById('find-panel'))) o.push('find'); if (v(document.getElementById('settings-panel'))) o.push('settings');
  if (Array.from(document.querySelectorAll('[id^="json-editor-"]')).some(v)) o.push('editor'); const m = document.getElementById('mobile-pill'); if (m && m.style.display === 'block') o.push('menu'); return o.join('+'); });
const menu = async (p) => { if (!(await shown(p)).includes('menu')) { await p.click('#mobile-trigger'); await sleep(1300); } };
const settings = async (p) => { await p.click('#pill-settings'); await sleep(900); };
const editor = async (p) => { await p.evaluate(() => { const e = window.APP._jsonRegistry.filter((x) => /^rates_/.test(x.id))[0]; window.APP._openJsonEditor(e); }); await p.waitForSelector('[id^="json-editor-rates_"]', { state: 'visible', timeout: 20000 }); await sleep(500); };
const esc = async (p) => { await p.keyboard.press('Escape'); await sleep(900); return shown(p); };
const find = async (p) => { await p.keyboard.press('f'); await p.waitForSelector('#find-tree .find-tree-row', { state: 'visible', timeout: 30000 }); await sleep(600); };

async function reach(h, sel, what) { const e = await entries(h.page, sel), bad = await unmet(h.page, sel); h.ok(what + ': every entry is reached', e.n > 1 && bad.length === 0, (e.n - bad.length) + ' of ' + e.n + (bad.length ? ', not: ' + bad.slice(0, 4).join(' | ') : '')); return e; }
const ROWS = {
  R1: async (h) => { const p = h.page; await menu(p); await settings(p); await reach(h, '#settings-panel', 'Settings as it opens'); const s = await openSections(p, '#settings-panel'); await reach(h, '#settings-panel', 'Settings with its ' + s.length + ' sections open');
    await p.evaluate(() => document.querySelectorAll('#settings-panel, #settings-panel *').forEach((e) => { e.scrollTop = 0; }));
    const row = p.locator('#settings-panel [data-w-e]').filter({ hasText: /^5D Rate Pack \(/ }).first(); let at = null;
    for (let i = 0; i < 60; i++) { at = await row.boundingBox(); if (at && await row.evaluate((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !!t && e.contains(t); })) break; at = null; const b = await p.locator('#settings-panel').boundingBox(); await p.mouse.move(b.x + b.width / 2, Math.min(880, b.y + b.height - 30)); await p.mouse.wheel(0, 200); await sleep(60); }
    if (at) { await p.mouse.click(at.x + at.width / 2, at.y + at.height / 2); await sleep(1500); } h.ok('the rate pack is reached by the wheel and opens by a click', !!at && (await shown(p)).includes('editor'), at ? 'at y=' + Math.round(at.y) : 'never in sight');
    if (await p.$('#settings-panel .bim-panel-close')) h.ok('the × stays in sight', await p.evaluate(() => { const r = document.querySelector('#settings-panel .bim-panel-close').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })); },
  R2: async (h) => { const p = h.page, sel = '[id^="json-editor-rates_"]'; await menu(p); await editor(p); await reach(h, sel, 'the rate editor'); },
  R3: async (h) => { const p = h.page; await menu(p); await find(p); await p.locator('#find-tree .find-tree-row').first().locator('span').nth(1).click(); await p.waitForSelector('#find-erp-btn', { state: 'visible', timeout: 20000 }); await sleep(800);
    const hit = (sel) => p.evaluate((sel) => { const e = document.querySelector(sel), r = e.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, t = document.elementFromPoint(x, y); return { ok: !!t && (t === e || e.contains(t)), at: Math.round(x) + ',' + Math.round(y), met: t ? t.id || (t.parentElement || {}).id || t.tagName : 'nothing' }; }, sel);
    const e = await hit('#find-erp-btn'); h.ok('› ERP is met by a click at its middle', e.ok, 'at ' + e.at + ' met ' + e.met);
    await entries(p, '#find-panel'); const u = await p.evaluate(() => { const pill = document.getElementById('mobile-pill'), all = Array.from(document.querySelectorAll('#find-panel [data-w-e]')); return { n: all.length, rail: pill.querySelectorAll('button').length, under: all.filter((e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return t && pill.contains(t); }).length }; });
    h.ok('no entry of Find lies under the menu', u.n > 1 && u.rail > 1 && u.under === 0, 'entries=' + u.n + ' menu buttons=' + u.rail + ' under=' + u.under);
    await p.click('#find-close'); await sleep(500); await settings(p); const s = await p.evaluate(() => { const b = document.getElementById('settings-panel').getBoundingClientRect(); return { right: b.right, rail: Math.min(...Array.from(document.querySelectorAll('#mobile-pill button')).map((x) => x.getBoundingClientRect().left)) }; });
    h.ok('Settings alone stands beside the menu, not under it', s.right <= s.rail, 'its right edge=' + Math.round(s.right) + ' the menu from=' + Math.round(s.rail)); },
  R4: async (h) => { const p = h.page; await menu(p); await find(p); await settings(p); await editor(p); const s0 = await shown(p), s = []; if (s0 !== 'find+settings+editor+menu') { h.cannot = 'the four did not open: ' + s0; return; }
    for (let i = 0; i < 4; i++) s.push(await esc(p)); h.ok('each Escape closes one, the last used first', s.join(' > ') === 'find+settings+menu > find+menu > menu > ', s0 + ' > ' + s.join(' > '));
    await menu(p); await settings(p); await editor(p); await settings(p); await settings(p); const a = await shown(p), b = await esc(p), c = await esc(p); h.ok('Settings opened again over the editor goes first', a === 'settings+editor+menu' && b === 'editor+menu' && c === 'menu', [a, b, c].join(' > ')); },
  R5: async (h) => { const p = h.page; await menu(p); await editor(p); await settings(p); const f = p.locator('[id^="json-editor-rates_"] input:visible').first(); if (!await f.count()) { h.cannot = 'the editor has no field in sight'; return; }
    await f.click(); const a = await shown(p), b = await esc(p); h.ok('Escape in a field of the editor closes the editor only', a === 'settings+editor+menu' && b === 'settings+menu', a + ' > ' + b); },
  R6: async (h) => { const p = h.page; h.errs.length = 0; const n = h.cons.length, [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 30000 }), p.keyboard.press('Control+o')]); await fc.setFiles(h.db);
    await p.waitForSelector('#merge-new-btn', { state: 'visible', timeout: 30000 }); await Promise.all([p.waitForURL(/import/, { timeout: 60000 }), p.click('#merge-new-btn')]); if (!await ready(p)) { h.cannot = 'the local file was not ready in ' + LOAD_MS + ' ms'; return; } await sleep(5000);
    const mine = h.errs.filter((t) => t.includes('import://')), other = h.errs.filter((t) => !t.includes('import://')), done = h.cons.slice(n).filter((t) => t.includes('§DB_REOPEN')).pop() || '';
    h.ok('no console error names import://', mine.length === 0, 'errors=' + mine.length + (mine.length ? ': ' + mine.map((t) => (/import:\/\/\S+/.exec(t) || [''])[0]).join(' ') : ''));
    h.ok('the local file is drawn whole', /verdict=COMPLETE/.test(done), done); say('  other console errors (not judged): ' + (other.length ? other.join(' | ') : 'none')); },
  R7: async (h) => { const p = h.page; if (!await p.evaluate(() => !!(window._caps && window._caps.phone))) { h.cannot = 'the page does not take this for a phone'; return; } await p.evaluate(() => window._openSettingsPanel()); await sleep(1200);
    const r = await p.evaluate(() => { const s = document.getElementById('settings-panel'), b = s.getBoundingClientRect(); return { in: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight, box: [b.left, b.top, b.right, b.bottom].map(Math.round).join(), two: s.children[1].scrollHeight > s.children[1].clientHeight + 1 && getComputedStyle(s.children[1]).overflowY === 'auto' }; });
    h.ok('the sheet stands in the window', r.in, r.box); h.ok('one scroller: the sheet', !r.two); await reach(h, '#settings-panel', 'Settings on a phone as it opens'); await openSections(p, '#settings-panel'); await reach(h, '#settings-panel', 'Settings on a phone with its sections open'); fs.appendFileSync(LOGF, '  [phone] ' + h.cons.filter((t) => /§SHEET|§PANEL_FIT/.test(t)).join(' | ') + '\n'); } };

(async () => {
  const db = P.input('buildings', 'Duplex_extracted.db'); let chromium; try { chromium = require(P.nodeModule('playwright')).chromium; } catch (e) { say(e.message); unsure++; end('INCONCLUSIVE'); }
  if (!fs.existsSync(db)) { say('  INCONCLUSIVE no ' + db); unsure++; end('INCONCLUSIVE'); }
  const env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS; const browser = await chromium.launch({ headless: true, env, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const want = (n) => !process.env.ONLY || process.env.ONLY.split(',').includes(n), run = (n, o, fn) => session(browser, db, n, o, async (h) => { h.db = db; await fn(h); });
  for (const n of Object.keys(ROWS).filter(want)) { const h = await run(n, { phone: n === 'R7' }, ROWS[n]); if (h.cannot || !h.judged) { unsure++; say('  INCONCLUSIVE ' + n + ' — ' + (h.cannot || 'judged nothing')); } }
  if (!BEFORE) for (const b of Object.keys(BREAKS).filter(want)) { const h = await run('RED ' + b, { brk: b }, ROWS[BREAKS[b][3]]);
    if (h.cannot) { unsure++; say('  INCONCLUSIVE RED ' + b + ' — ' + h.cannot); } else { if (h.failed.length) pass++; else fail++; say('  ' + (h.failed.length ? 'PASS' : 'FAIL') + ' RED ' + b + ' fails ' + BREAKS[b][3] + ': ' + (h.failed.join('; ') || 'nothing failed')); } }
  await browser.close(); end(fail ? 'FAIL' : unsure || !pass ? 'INCONCLUSIVE' : 'PASS');
})().catch((e) => { say('  ERROR ' + String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); unsure++; end('INCONCLUSIVE'); });
