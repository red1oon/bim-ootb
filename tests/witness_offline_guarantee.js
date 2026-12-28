// SPDX-License-Identifier: MIT
// W-OFFLINE-GUARANTEE — spec: bim-compiler prompts/OFFLINE_HUB_SW_SCOPE_GAP.md §GUARANTEE. Read the §OFFG lines after every run.
// ISSUE: choosing to go offline did not guarantee it: modules left out, "ready" unchecked, an update emptied the store.
// HOW: fresh profile, one building, the user's own call (APP.startOfflineDownload), nothing else opened. Own server: it can go down, serve a changed sw.js, or break one file.
// PROVES: common/sw_backfill.js, common/about_diy.js, viewer/scene.js
'use strict';
const path = require('path'), os = require('os'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright')); }
const DB = process.env.OFFLINE_DB || os.homedir() + '/bim-ootb/buildings/Duplex_extracted.db';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const sleep = ms => new Promise(r => setTimeout(r, ms));

const srv = { down: false, sw: null, broken: new Set(), asked: [] };
const server = http.createServer((q, r) => {
  if (srv.down) return q.socket.destroy();
  const u = path.posix.normalize(decodeURIComponent(q.url.split('?')[0]));
  srv.asked.push(u);
  if (srv.broken.has(u)) { r.writeHead(500); return r.end(); }
  if (u === '/viewer/sw.js' && srv.sw) { r.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' }); return r.end(srv.sw); }
  const f = u === '/buildings/' + path.basename(DB) ? DB : path.join(ROOT, u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});

let fails = 0;
const claim = (id, ok, text) => { if (!ok) fails++; console.log('§OFFG ' + id + ' ' + (ok ? 'PASS' : 'FAIL') + ' ' + text); };

(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + server.address().port;
  const sw0 = fs.readFileSync(path.join(ROOT, 'viewer/sw.js'), 'utf8');
  const set = JSON.parse(sw0.match(/const OFFLINE_SET = (\[.*?\]);\n/)[1]);
  const v0 = sw0.match(/const CACHE_VERSION = '(v[0-9a-f]+)'/)[1];
  const br = await chromium.launch({ args: ['--no-sandbox'] }), ctx = await br.newContext(), pg = await ctx.newPage();
  const log = []; pg.on('console', m => log.push(m.text()));
  const url = base + '/viewer/viewer.html?db=/buildings/' + path.basename(DB) + '&ghost=1';
  const done = () => pg.waitForFunction(() => /DONE — /.test(document.body.innerText), null, { timeout: 240000 });
  const ask = type => pg.evaluate(t => navigator.serviceWorker.ready.then(reg => new Promise(res => { const ch = new MessageChannel(); ch.port1.onmessage = e => { if (e.data.finished || t === 'GET_PRECACHE') res(e.data); }; reg.active.postMessage({ type: t }, [ch.port2]); })), type);
  const everyFile = () => pg.evaluate(async list => { const bad = []; let i = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (i < list.length) { const f = list[i++]; try { const r = await fetch(f); if (r.status !== 200) bad.push(f); } catch (e) { bad.push(f); } } })); return bad; }, set.map(e => e[0]));

  await pg.goto(url); await done();
  const before = await ask('OFFLINE_CHECK');
  claim('G0', before.chosen === false && before.missing.length > 0, `before the choice: chosen=${before.chosen} missing=${before.missing.length} of ${before.total} (the check can report not-ready)`);
  await pg.evaluate(() => { window.APP.startOfflineDownload(); });
  await pg.waitForFunction(() => /ready offline/i.test((document.getElementById('pwa-status') || {}).textContent || ''), null, { timeout: 600000 });
  const said = await pg.evaluate(() => document.getElementById('pwa-status').textContent);
  claim('G3', /^Ready offline: /.test(said), 'the screen says: ' + said);

  srv.down = true; await (await ctx.newCDPSession(pg)).send('Network.clearBrowserCache');
  await pg.reload(); await done();
  const bad = await everyFile();
  claim('G1', set.length > 500 && bad.length === 0, `server down: building reopened, files_asked=${set.length} failed=${bad.length} ${bad.slice(0, 8).join(' ')}`);

  // update 1: one file changed (not on the install list)
  srv.down = false;
  const changed = set.find(e => e[0] === 'find_ask.js');
  const sw1 = sw0.replace(v0, 'v11111111').replace(JSON.stringify(changed), JSON.stringify([changed[0], '00000001']));
  srv.sw = sw1; srv.asked = [];
  await pg.evaluate(() => navigator.serviceWorker.ready.then(r => r.update()));
  let ver = ''; for (let i = 0; i < 120 && ver !== 'v11111111'; i++) { await sleep(2000); ver = (await ask('GET_PRECACHE').catch(() => ({}))).version || ''; }
  // every install fetches its install list afresh by design: PRECACHE_ASSETS + SHELL_LIBS
  const shell = [...sw0.match(/const SHELL_LIBS = \[([\s\S]*?)\n\];/)[1].matchAll(/^\s*'([^']+)'/gm)].map(x => x[1]);
  const precache = new Set((await ask('GET_PRECACHE')).assets.concat(shell).map(a => path.posix.normalize('/viewer/' + a.split('?')[0])));
  const again = [...new Set(srv.asked)].filter(u => set.some(e => path.posix.normalize('/viewer/' + e[0]) === u) && !precache.has(u));
  const c1 = await ask('OFFLINE_CHECK');
  claim('G4a', ver === 'v11111111' && c1.missing.length === 0 && again.length === 1 && again[0] === '/viewer/find_ask.js', `update: version=${ver} missing=${c1.missing.length} downloaded_outside_install_list=${again.length + ' ' + JSON.stringify(again.slice(0, 12))}`);

  // update 2: a changed file cannot be fetched -> the old version must stay whole
  srv.sw = sw1.replace('v11111111', 'v22222222').replace(JSON.stringify([changed[0], '00000001']), JSON.stringify([changed[0], '00000002'])); srv.broken.add('/viewer/find_ask.js'); srv.asked = [];
  await pg.evaluate(() => navigator.serviceWorker.ready.then(r => r.update()).catch(() => {}));
  for (let i = 0; i < 60 && !srv.asked.includes('/viewer/find_ask.js'); i++) await sleep(2000);
  await sleep(8000);
  const ver2 = (await ask('GET_PRECACHE')).version, c2 = await ask('OFFLINE_CHECK');
  claim('G4b', srv.asked.includes('/viewer/find_ask.js') && ver2 === 'v11111111' && c2.missing.length === 0, `broken update: tried=${srv.asked.includes('/viewer/find_ask.js')} running=${ver2} missing=${c2.missing.length}`);

  // a lost file is named, and the screen does not say ready
  await pg.evaluate(async () => { for (const n of await caches.keys()) if (n.indexOf('bim-ootb-') === 0) { const c = await caches.open(n); await c.delete(new URL('find_talk.js', location.href).href, { ignoreSearch: true }); } });
  srv.down = true;
  const st = await pg.evaluate(() => window.APP.offlineStatus());
  claim('G3b', st.ready === false && st.missing.some(u => u.endsWith('/find_talk.js')) && /NOT ready/.test(st.text), `one file removed: ready=${st.ready} missing=${JSON.stringify(st.missing.map(u => u.split('/').pop()))}`);

  // back online: the next open repairs what is missing
  srv.down = false; srv.sw = sw1; srv.broken.clear(); await pg.reload(); await done();
  let c3 = { missing: [1] }; for (let i = 0; i < 40 && c3.missing.length; i++) { await sleep(2000); c3 = await ask('OFFLINE_CHECK'); }
  claim('G5', c3.missing.length === 0, `reopened online: missing=${c3.missing.length} without pressing anything`);

  // installing is the choice: a fresh device, only the browser's installed event
  const ctx2 = await br.newContext(), pg2 = await ctx2.newPage(); srv.sw = null;
  await pg2.goto(url); await pg2.waitForFunction(() => /DONE — /.test(document.body.innerText), null, { timeout: 240000 });
  await pg2.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  let said2 = ''; try { await pg2.waitForFunction(() => /ready offline/i.test((document.getElementById('pwa-status') || {}).textContent || ''), null, { timeout: 400000 }); said2 = await pg2.evaluate(() => document.getElementById('pwa-status').textContent); } catch (e) { said2 = 'nothing within 400 s'; }
  claim('G2', /^Ready offline: /.test(said2), 'installed, nothing pressed: ' + said2.slice(0, 120));

  // ERP: the same guarantee, on a fresh device
  {
    const erpSet = JSON.parse(fs.readFileSync(path.join(ROOT, 'erp/sw.js'), 'utf8').match(/const OFFLINE_SET = (\[.*?\]);\n/)[1]);
    const c = await br.newContext(), p = await c.newPage(); srv.sw = null; srv.down = false; srv.broken.clear();
    const login = () => p.waitForSelector('#idmp-login-clients .nm', { timeout: 180000 });
    await p.goto(base + '/erp/idempiere.html'); await login(); await sleep(6000);
    await p.evaluate(() => window.AboutDIY.open('diy'));
    const btn = await p.$('[data-offline-go]'), shown = !!btn && await btn.isVisible();
    claim('E0', shown, 'ERP: About, Run it yourself shows the button: ' + shown);
    await btn.click();
    let t = ''; try { await p.waitForFunction(() => /ready offline/i.test((document.getElementById('pwa-status') || {}).textContent || ''), null, { timeout: 500000 }); t = await p.evaluate(() => document.getElementById('pwa-status').textContent); } catch (e) { t = 'nothing within 500 s'; }
    claim('E1', /^Ready offline: .*your books/.test(t), 'ERP says: ' + t.slice(0, 160));
    srv.down = true; await (await c.newCDPSession(p)).send('Network.clearBrowserCache');
    await p.reload(); await login();
    const bad = await p.evaluate(async list => { const bad = []; let i = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (i < list.length) { const f = list[i++]; try { const r = await fetch(f); if (r.status !== 200) bad.push(f); } catch (e) { bad.push(f); } } })); return bad; }, erpSet.map(e => e[0]));
    claim('E2', erpSet.length > 500 && bad.length === 0, `ERP, server down: sign-in shown again, files_asked=${erpSet.length} failed=${bad.length} ${bad.slice(0, 8).join(' ')}`);
    const st = await p.evaluate(() => window.Offline.status());
    claim('E3', st.ready === true && st.data.files === 1 && st.data.missing.length === 0, `ERP offline status: ready=${st.ready} files_missing=${st.missing.length} data_missing=${JSON.stringify(st.data.missing)}`);
  }

  console.log('§OFFG_STATE ' + log.filter(l => /§OFFLINE_(STATE|DL_FAIL)/.test(l)).slice(0, 4).join(' | '));
  await br.close(); server.close();
  console.log('§OFFG_VERDICT ' + (fails ? 'FAIL' : 'PASS'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§OFFG_VERDICT INCONCLUSIVE ' + e.stack); process.exit(1); });
