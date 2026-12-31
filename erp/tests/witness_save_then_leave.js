#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-SAVE-THEN-LEAVE (bim-compiler prompts/BETA_LANE.md §SAVE-THEN-LEAVE; docs/BetaCheckSheet.md gate 11: no fault that loses work). Read the log after every run.
// ISSUE it proves or disproves: Save accepts a new record, clears the typed draft, and writes the record a moment later. A person who leaves the page in between loses it with no word.
//   FAIL = the record is not there afterwards AND the browser never asked "leave this page?". Kept, or asked, = PASS.
// Oracle: a fresh load of the page reads the record from the store by its own key. Control: the same record, left only after it was written, must be there; else INCONCLUSIVE.
// It also says how long the writing takes on this machine (§SAVE_LEAVE_TIME).
// PROVES: erp/crud_overlay.js
// Run: [LIVE_URL=1] env -u DBUS_SESSION_BUS_ADDRESS node erp/tests/witness_save_then_leave.js     (without LIVE_URL: this tree)
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright'));
const { liveBase, liveVersion } = require('../../witness_kit/live');
const { showAllRows } = require('./legacy_open.js');   // the window opens as legacy opens it: Find first
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml' };
const say = s => console.log(s), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let base = liveBase(), srv = null, ver = 'local', okVer = true;
  if (base) { const v = await liveVersion(base, 'erp'); say(v.line); ver = 'live cache=' + v.cache + ' commit=' + v.sha; okVer = v.ok; }
  else { srv = http.createServer((q, r) => { const p = path.join(ROOT, path.posix.normalize(decodeURIComponent(q.url.split('?')[0]))); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + srv.address().port + '/'; }
  const br = await chromium.launch({ headless: true, args: ['--disable-gpu'] }), page = await (await br.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const L = [], url = base.replace(/\/?$/, '/') + 'erp/idempiere.html?login=GardenAdmin&window=140'; let asked = 0;
  page.on('console', m => L.push([Date.now(), m.text()])); page.on('dialog', d => { if (d.type() === 'beforeunload') asked++; d.accept().catch(() => {}); });
  const open = async () => { await page.goto(url, { waitUntil: 'load', timeout: 180000 }); await page.waitForSelector('#idmp-toolbar [data-tb="new"]', { timeout: 120000 }); await sleep(1200); await showAllRows(page); await sleep(300); };
  const there = value => page.evaluate(v => new Promise(res => { const c = window.__crud, f = () => { const db = c.kernelDb && c.kernelDb(); if (!db) return res(null); const r = c.core.listTip(db, 'm_product', 'm_product_id', [], null); res(((r && r.rows) || []).filter(x => x.value === v).length); }; if (c.withSidecar) c.withSidecar(f); else f(); }), value);
  /** a new product typed and saved; leaves `wait` ms after the click ('kept' = after the record is written) */
  const go = async (value, wait) => {
    await open(); await page.click('#idmp-toolbar [data-tb="new"]', { timeout: 15000 }); await page.waitForSelector('#idmp-inline-mount .cfrow', { timeout: 15000 }); await sleep(800);
    for (const [col, re] of [['m_product_category_id', 'Standard'], ['c_taxcategory_id', '.'], ['c_uom_id', '^Each']]) await page.evaluate(([c, r]) => { const s = document.querySelector('#idmp-inline-mount select[data-col="' + c + '"]'); if (!s) return; const o = [...s.options].find(x => x.value && new RegExp(r).test(x.text)); if (o) { s.value = o.value; s.dispatchEvent(new Event('change', { bubbles: true })); } }, [col, re]);
    for (const [c, v] of [['value', value], ['name', 'Kept ' + value]]) { const f = page.locator('#idmp-inline-mount input[data-col="' + c + '"]').first(); await f.fill(v); await f.blur(); await sleep(200); }
    const n = L.length, t = Date.now(), has = re => L.slice(n).find(l => re.test(l[1])); asked = 0; await page.click('#idmp-toolbar [data-tb="save"]');
    if (wait === 'kept') { for (let i = 0; i < 300 && !has(/§CRUD-PERSIST key=m_product /); i++) await sleep(100); } else await sleep(wait);
    const ok = has(/§CRUD validate key=m_product verb=create ok/), kept = has(/§CRUD-PERSIST key=m_product /), left = Date.now() - t; await open(); await sleep(1500);
    return { accepted: !!ok, ms: ok && kept ? kept[0] - ok[0] : null, left, writtenBeforeLeaving: !!kept, asked, there: await there(value) };
  };
  const tag = 'L' + Date.now().toString(36); let v = 'INCONCLUSIVE', ctl = null; const R = [];
  try {
    ctl = await go(tag + 'C', 'kept'); say('§SAVE_LEAVE_TIME accepted_to_written_ms=' + ctl.ms + ' control=' + JSON.stringify(ctl));
    for (const w of [0, 300]) { const r = await go(tag + 'W' + w, w); R.push(r); say('§SAVE_LEAVE left_after_ms=' + r.left + ' ' + JSON.stringify(r)); }
    const judged = R.filter(r => r.accepted && !r.writtenBeforeLeaving);   // left inside the gap; a write that was quicker judged nothing
    v = !okVer || ctl.there !== 1 || !judged.length ? 'INCONCLUSIVE' : judged.some(r => !r.there && !r.asked) ? 'FAIL' : 'PASS';
    say('§SAVE_LEAVE verdict=' + v + ' judged=' + judged.length + ' lost_without_a_word=' + judged.filter(r => !r.there && !r.asked).length + ' asked=' + judged.filter(r => r.asked).length + ' site=' + ver);
  } catch (e) { say('§SAVE_LEAVE verdict=INCONCLUSIVE harness=' + JSON.stringify(e.message.slice(0, 300))); }
  await br.close(); if (srv) srv.close(); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2);
})();
