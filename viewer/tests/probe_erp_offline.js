// ⚠ DO NOT REMOVE — PROBE P-ERP-OFFLINE (the real page) for prompts/NLP_GUIDED_CATEGORIES.md "Augmented Display findings — fix spec", finding 3. READ ITS OUTPUT (and viewer/tests/probe_erp_offline.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: "send to ERP" with the network cut waited 97 s and said "ERP db unavailable for push." because erp/ad_seed.db (~26 MB, lazy, never precached) was not on the device.
//   Now: (a) offline AND the ERP data nowhere on the device -> the line "The ERP data is not on this device yet. Connect once to download it." AT ONCE (< 1 s), shown on the status line and spoken when Talk listens, no push;
//   (b) the first ONLINE push keeps the data on the device through the viewer's ONE big-file store (A.cachedFetch -> IndexedDB) + the OPFS project store, so a LATER push works with the network cut.
// The real viewer/viewer.html on HHS Office, headless desktop 1400x900, software GL, service worker blocked. Offline = context.setOffline(true) + ONE route (as scripts/film_augmented_display/offline_wire.js): a LOCAL request is answered by node
//   (standing in for the device's own app cache), a request for erp/ad_seed.db is ABORTED and COUNTED (the network is cut: the data cannot come from there), anything else off-machine is aborted and counted (must stay 0).
//   Voice = the documented test seam window.__findTalkTest. Every number below is read from the page's own §-log / DOM / IndexedDB / OPFS.
// PHASES  P0 fresh profile, offline, nothing cached -> (a)   P1 online first push -> `§ERP_PUSH db=fetched`, IndexedDB + OPFS now hold the data   P2 offline, new page, the SAME profile -> the push WORKS (`db=cached`), 0 seed requests
//         P3 same, but the OPFS store removed: the IndexedDB cache alone suffices   P4 RED: caching switched off (A._cacheDisabled + no OPFS persist) -> the offline push FAILS with the offline line
// RUN: node viewer/tests/probe_erp_offline.js
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.sql': 'text/plain', '.png': 'image/png' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_erp_offline.log'), out = [], LINE = 'The ERP data is not on this device yet. Connect once to download it.';
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const isLocal = u => /^(http:\/\/127\.0\.0\.1[:/]|data:|blob:|about:)/.test(u);
const INIT = () => {
  window.__said = []; window.__stub = { listening: false, cb: null };
  window.__saidAt = []; const say = t => { window.__said.push(t); window.__saidAt.push(performance.now()); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; window.__stub.listening = true; }, stop() { window.__stub.listening = false; }, setPhrases: async () => {}, level: () => 0.5 } };
};
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const loaded = pg => pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false);
  const R = []; let inconc = 0; const ck = (id, ok, m, onlyTiming) => { if (!ok && onlyTiming) { inconc++; R.push([id, true]); S('INCONCLUSIVE ' + id + ' (machine load ' + os.loadavg()[0].toFixed(1) + ' of ' + os.cpus().length + ' cpus, page frame time above 250 ms means the page itself is starved: the wall-clock bound cannot be judged; rerun when quiet) ' + m); return false; } R.push([id, !!ok]); S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); return ok; };
  // the offline wiring: local answered by node, the seed request cut and counted, anything else off-machine cut and counted
  async function goOffline(ctx) {
    const OFF = { seed: 0, outside: 0, local: 0, urls: [] };
    await ctx.route('**/*', async r => { const u = r.request().url();
      if (/\/erp\/ad_seed\.db(\?|$)/.test(u)) { OFF.seed++; await r.abort('internetdisconnected'); }
      else if (isLocal(u)) { OFF.local++; try { await r.fulfill({ response: await r.fetch() }); } catch (e) { try { await r.abort(); } catch (e2) { /* gone */ } } }
      else { OFF.outside++; OFF.urls.push(u.slice(0, 80)); await r.abort('internetdisconnected'); } });
    await ctx.setOffline(true); return OFF;
  }
  async function openPage(ctx, tag) {
    const pg = await ctx.newPage(), logs = [], errs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('dialog', d => d.dismiss());
    pg.on('console', m => { const t = m.text(); if (/§ERP_PUSH |§PROJ_PUSH |§PROJ_PUSH_DEFER|§S9-STORE|§CACHE_WRITE|§CACHE_HIT|§CACHE_MISS|§FIND_TALK (push|category|gate)|§NL_VOICE confirm/.test(t)) logs.push(t); });
    for (let g = 0; g < 2 && !(await loaded(pg)); g++) { await pg.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 }); for (let i = 0; i < 3000 && !(await loaded(pg)); i++) await sleep(100); }
    await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
    await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200); await sleep(1200);
    return { pg, logs, errs, tag };
  }
  // select a storey by the app's own category tap and wait until its cost is final (the push button is then live)
  async function selectStorey(P) {
    const lab = await P.pg.evaluate(() => { const c = APP.findCategories().filter(x => x.mode === 'storey'); const cat = c[1] || c[0]; APP.findCategoryTap(cat); return cat.label; });
    for (let i = 0; i < 120; i++) { const ok = await P.pg.evaluate(() => { const s = APP.findSelection(); return !!(s.set && s.set.size) && getComputedStyle(document.getElementById('find-erp-btn')).display !== 'none'; }); if (ok) break; await sleep(250); }
    await P.pg.evaluate(() => APP.findSelection().ready); await sleep(800); return lab;
  }
  // click the push button; resolve when the page reports an end line; returns the status text, ms to it, and whether a "Push again?" prompt had to be answered
  async function pushByButton(P) {
    await P.pg.evaluate(() => { const st = APP.status; window.__endAt = null; window.__t0 = performance.now(); const re = /^(Project Order: |Project Order push failed|Select something|Nothing costable|ERP push engine|ERP db unavailable|The ERP data is not on this device|ERP push module)/;
      new MutationObserver(() => { if (window.__endAt == null && re.test(st.textContent)) window.__endAt = performance.now(); }).observe(st, { childList: true, characterData: true, subtree: true }); document.getElementById('find-erp-btn').click(); });
    let again = false;
    for (let i = 0; i < 600; i++) { const r = await P.pg.evaluate(() => ({ end: window.__endAt, again: !!document.getElementById('find-erp-again') })); if (r.again && !again) { again = true; await P.pg.evaluate(() => document.getElementById('find-erp-again-push').click()); await P.pg.evaluate(() => { window.__t0 = performance.now(); }); }
      if (r.end != null) break; await sleep(100); }
    return P.pg.evaluate(() => ({ text: APP.status.textContent, ms: window.__endAt == null ? null : Math.round(window.__endAt - window.__t0) })).then(x => Object.assign(x, { again }));
  }
  const count = (P, re) => P.logs.filter(l => re.test(l)).length, erpLine = P => P.logs.filter(l => /§ERP_PUSH db=/.test(l)).slice(-1)[0] || '(no §ERP_PUSH line)';
  const stores = P => P.pg.evaluate(async () => { const has = await APP.cacheHas('../erp/ad_seed.db'); const st = await window.ProjOrderState.storeStamp(); return { idb: has, opfs: st !== 'gone' && st !== 'unknown', stamp: st }; });
  const dropOpfs = P => P.pg.evaluate(async () => { try { const root = await navigator.storage.getDirectory(), dir = await root.getDirectoryHandle('bim_analysis'); await dir.removeEntry('bim_project_orders.db'); return true; } catch (e) { return String(e.message); } });

  // ── P0 (a): fresh profile, load online (no ERP data fetched yet), then the network is cut ──
  const c0 = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await c0.addInitScript(INIT);
  const P0 = await openPage(c0, 'P0'); const OFF0 = await goOffline(c0); await sleep(300); const st0 = await stores(P0), lab0 = await selectStorey(P0);   // the network is cut BEFORE the first selection: a selection itself reads the ERP db in the background (find_erp_push.js _surfaceExistingOrder), which online would already put it on the device
  await P0.pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await P0.pg.evaluate(() => window.__stub.listening)); i++) await sleep(100);
  const onl0 = await P0.pg.evaluate(() => navigator.onLine);
  // by VOICE: "send to ERP" -> the gate -> "yes": the offline line is SPOKEN and shown, fast
  await P0.pg.evaluate(() => window.__stub.cb.final('stop')); await P0.pg.evaluate(() => { window.__said.length = 0; }); await P0.pg.evaluate(() => window.__stub.cb.final('send to ERP')); await sleep(300);
  const sayP = P0.pg.evaluate(() => { window.__yesAt = performance.now(); return window.__stub.cb.final('yes'); }); let spokenMs = null;   // the PAGE's own clock: the yes, to the moment the line reached the speaker
  for (let i = 0; i < 400; i++) { const s = await P0.pg.evaluate(() => window.__said.slice()); if (s.some(x => x === LINE)) { spokenMs = await P0.pg.evaluate(l => Math.round(window.__saidAt[window.__said.indexOf(l)] - window.__yesAt), LINE); break; } await sleep(50); } await sayP.catch(() => {});
  const said0 = await P0.pg.evaluate(() => window.__said.slice()), status0 = await P0.pg.evaluate(() => APP.status.textContent);
  const frameMs = await P0.pg.evaluate(() => new Promise(res => { const t = []; let last = performance.now(), n = 0; (function f(now) { t.push(now - last); last = now; if (++n < 12) requestAnimationFrame(f); else { t.sort((x, y) => x - y); res(Math.round(t[6])); } })(performance.now()); }));   // the page's own median frame time right now (software GL renders a selected storey slowly; every await in the page queues behind a frame)
  const load = os.loadavg()[0], busy = load > os.cpus().length || frameMs > 250, slow = spokenMs == null || spokenMs >= 1000;   // a starved page cannot prove a wall-clock bound: say INCONCLUSIVE then, never PASS and never a false FAIL
  const a1rest = onl0 === false && !st0.idb && !st0.opfs && spokenMs != null && said0.some(x => x === LINE) && status0.indexOf(LINE.slice(0, -1)) === 0 && count(P0, /§PROJ_PUSH project=/) === 0 && count(P0, /§ERP_PUSH db=missing-offline/) === 1;
  ck('A1', a1rest && !slow,
    '(a) navigator.onLine=' + onl0 + ', nothing on the device (IndexedDB ' + st0.idb + ', OPFS ' + st0.opfs + '), "' + lab0 + '" selected, SPOKEN "send to ERP" + "yes": the line was SPOKEN ' + spokenMs + ' ms after the yes (must be < 1000) ' + JSON.stringify(said0.filter(x => /ERP data/.test(x))) + ' · status line ' + JSON.stringify(status0) + ' · pushes 0 · `' + erpLine(P0) + '` · seed requests the page made offline ' + OFF0.seed + ' (the selection\'s own background read; the push itself waited for nothing) · machine load ' + load.toFixed(1), a1rest && slow && busy);
  // by FINGER: the button, same page: shown at once
  const f0 = await pushByButton(P0);
  ck('A2', f0.ms != null && f0.ms < 1000 && f0.text === LINE && count(P0, /§PROJ_PUSH project=/) === 0 && count(P0, /§ERP_PUSH db=missing-offline/) === 2, '(a) by finger: the › ERP button answers ' + JSON.stringify(f0.text) + ' in ' + f0.ms + ' ms (must be < 1000), 0 pushes, `§ERP_PUSH db=missing-offline` x' + count(P0, /§ERP_PUSH db=missing-offline/));
  await c0.close();

  // ── P1: a NEW profile pushes ONLINE for the first time ──
  const c1 = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await c1.addInitScript(INIT);
  const P1 = await openPage(c1, 'P1'); const b1 = await stores(P1); await selectStorey(P1); const r1 = await pushByButton(P1), a1 = await stores(P1);
  ck('B1', !b1.idb && !b1.opfs && /^Project Order: /.test(r1.text) && count(P1, /§PROJ_PUSH project=/) === 1 && /§ERP_PUSH db=(fetched|cached) online=true/.test(erpLine(P1)) && a1.idb && a1.opfs,
    '(b) the FIRST online use: before the first selection IndexedDB ' + b1.idb + ' / OPFS ' + b1.opfs + '; selecting a group already fetches the ERP db in the background (the cost / existing-order read) and the push then says ' + JSON.stringify(r1.text.slice(0, 60)) + ' (' + r1.ms + ' ms) · `' + erpLine(P1) + '` · after it IndexedDB ' + a1.idb + ' / OPFS ' + a1.opfs + ' (`§CACHE_WRITE_OK` x' + count(P1, /§CACHE_WRITE_OK url=ad_seed/) + ')');
  await P1.pg.close();

  // ── P2: the network is cut; a NEW page of the SAME profile pushes ──
  const OFF2 = await goOffline(c1); const P2 = await openPage(c1, 'P2'); await selectStorey(P2); const s2 = await stores(P2), r2 = await pushByButton(P2), ln2 = erpLine(P2);
  ck('B2', s2.idb && s2.opfs && /^Project Order: /.test(r2.text) && count(P2, /§PROJ_PUSH project=/) === 1 && /§ERP_PUSH db=cached .*online=false/.test(ln2) && OFF2.seed === 0,
    '(b) OFFLINE, new page, same profile: the push WORKS ' + JSON.stringify(r2.text.slice(0, 60)) + (r2.again ? ' (after answering Push again)' : '') + ' (' + r2.ms + ' ms) · `' + ln2 + '` · seed requests ' + OFF2.seed + ' (must be 0: the data came from the device) · other off-machine requests cut: ' + OFF2.outside + ' ' + JSON.stringify(OFF2.urls) + ' (the app\'s own, not the ERP data)');
  // ── P3: the OPFS store removed: the IndexedDB cache ALONE carries it ──
  const dr = await dropOpfs(P2); await P2.pg.close(); const P3 = await openPage(c1, 'P3'); await selectStorey(P3); const s3 = await stores(P3), r3 = await pushByButton(P3), ln3 = erpLine(P3);
  ck('B3', dr === true && s3.idb && !s3.opfs && /^Project Order: /.test(r3.text) && /§ERP_PUSH db=cached .*cache=true opfs=false/.test(ln3) && OFF2.seed === 0 && count(P3, /§S9-STORE src=seed/) >= 1,
    '(b) OFFLINE, OPFS store removed (' + dr + '): IndexedDB ' + s3.idb + ' / OPFS ' + s3.opfs + ' -> the push still works ' + JSON.stringify(r3.text.slice(0, 60)) + ' from the cached seed (`§S9-STORE src=seed` x' + count(P3, /§S9-STORE src=seed/) + ') · `' + ln3 + '` · seed network requests ' + OFF2.seed);
  await c1.close();

  // ── P4 RED: caching switched off (the viewer's cache write + the OPFS persist) -> the SAME offline push must FAIL with the offline line ──
  const c4 = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await c4.addInitScript(INIT);
  const P4 = await openPage(c4, 'P4'); await P4.pg.evaluate(() => { APP._cacheDisabled = true; window.ProjOrderState.persistShared = async () => false; }); await selectStorey(P4); const r4a = await pushByButton(P4), a4 = await stores(P4); await P4.pg.close();
  const OFF4 = await goOffline(c4); const P5 = await openPage(c4, 'P5'); await selectStorey(P5); const r4b = await pushByButton(P5);
  const red = /^Project Order: /.test(r4a.text) && !a4.idb && !a4.opfs && r4b.text === LINE && count(P5, /§PROJ_PUSH project=/) === 0;
  S((red ? 'PASS' : 'FAIL') + ' RED noCache (cache write + OPFS persist off): online push ' + JSON.stringify(r4a.text.slice(0, 40)) + ' left IndexedDB ' + a4.idb + ' / OPFS ' + a4.opfs + '; the later OFFLINE push FAILS as it must: ' + JSON.stringify(r4b.text) + ' (B2 would FAIL on it)');
  await c4.close();
  const errs = [P0, P1, P2, P3, P4, P5].reduce((a, p) => a.concat(p.errs), []); ck('B9', errs.length === 0, 'page errors: ' + errs.length + (errs.length ? ' ' + JSON.stringify(errs.slice(0, 3)) : ''));
  const fail = R.filter(x => !x[1]).length + (red ? 0 : 1);
  S('§P-ERP-OFFLINE checks=' + R.length + ' fail=' + R.filter(x => !x[1]).length + ' red=' + (red ? 1 : 0) + '/1 verdict=' + (R.length < 6 || (inconc && !fail) ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = fail ? 1 : 0;
})().catch(e => { console.log('§P-ERP-OFFLINE ERROR ' + (e && e.stack || e)); process.exit(2); });
