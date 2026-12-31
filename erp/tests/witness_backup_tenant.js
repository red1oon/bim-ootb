#!/usr/bin/env node
// ⚠ DO NOT REMOVE — W-ERP-BACKUP-TENANT (bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS2o-2). Read the log after every run.
// ISSUE IT PROVES OR DISPROVES (F1): a signed Backup did not bring a NEW company back after the browser's data was cleared, while
//   the panel said "Restored 37 ops". The company is rows of the dictionary database, the backup carried the op-log only.
// CLAIMS, by the page's own controls on idempiere.html (tenant setup, New Business Partner, Backup, clear ALL site data, Restore):
//   T1 every row the company birth added has AD_Client_ID >= 17 (so "rows of my companies" is the whole birth)
//   T2 the backup file holds those rows, table by table
//   T3 an altered company row is REJECTED and nothing is adopted
//   T4 after clear + Restore + reload the company is listed, its rows equal table by table, its Business Partner is back
//   T5 a file without company data (the old format) is reported INCOMPLETE, never as a plain "Restored"
//   T6 a different company already on the backup's id REJECTS the restore
// PROVES: erp/erp_persist_ui.js the backup carries the companies and says so when it cannot
// PROVES: erp/idempiere.html the resident company rows are written back by the one persist
// LIVE_URL ('1' = the public site) judges the released ERP (row E7; bim-compiler prompts/BETA_LANE.md §LIVE-CHECKS) and says its version. Unset: this tree, as before.
// Run: node erp/tests/witness_backup_tenant.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { liveBase, liveVersion } = require('../../witness_kit/live'), LIVE = liveBase();
let chromium;
try { chromium = require(__dirname + '/../../tests/node_modules/playwright').chromium; }
catch (e) { chromium = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright').chromium; }
const ROOT = path.join(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  fs.readFile(path.join(ROOT, p), (e, buf) => {
    if (e) { res.writeHead(404); res.end('404'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); res.end(buf);
  });
});
let pass = 0, fail = 0;
const ck = (id, ok, d) => { ok ? pass++ : fail++; console.log('§W-BKP-' + id + ' ' + d + ' => ' + (ok ? 'PASS' : 'FAIL')); };

(async () => {
  await new Promise(r => server.listen(0, r));
  const SITE = LIVE || 'http://localhost:' + server.address().port + '/', ORIGIN = new URL(SITE).origin, ERP = SITE + 'erp/idempiere.html';
  const ver = LIVE ? await liveVersion(LIVE, 'erp') : null; if (ver) console.log(ver.line);
  const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'w-bkp-'));
  const br = await chromium.launch(process.env.PUPPETEER_EXECUTABLE_PATH ? { executablePath: process.env.PUPPETEER_EXECUTABLE_PATH } : {});
  const errs = []; let started = false;   // started = the page's own §PLUGIN-BOOT line since the last navigation (one device at a time)
  const device = async () => {
    const ctx = await br.newContext({ viewport: { width: 1600, height: 700 }, acceptDownloads: true, serviceWorkers: 'block' });
    const pg = await ctx.newPage(); const d = { ctx, pg, dialogs: [] };
    pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
    pg.on('dialog', x => { d.dialogs.push(x.message()); x.accept(); });
    pg.on('console', m => { if (/^§PLUGIN-BOOT/.test(m.text())) started = true; if (/^§(INTEG-WIRE-B|BKP|OPLOG-REPLACE|GENESIS-RESIDENT-LIVE install)/.test(m.text())) console.log('  page| ' + m.text().slice(0, 300)); });
    return d;
  };
  const w = (pg, ms) => pg.waitForTimeout(ms);
  // The page is judged only when its start is over: the core plugin BIM Document stages one document type and its access rows in EVERY company at each start (plugins/bim_document.mjs),
  // after the sign-in list shows. Counted before that, a slow site read "2 tables differ" (live, 2026-12-31) and a fast one read "equal".
  const settled = async () => { for (let i = 0; i < 600 && !started; i++) await new Promise(r => setTimeout(r, 100)); if (!started) throw new Error('the page never said §PLUGIN-BOOT: its start is not over, nothing can be compared'); };
  const boot = async pg => { started = false; await pg.goto(ERP); await pg.waitForSelector('#idmp-login-clients .nm', { timeout: 180000 }); await settled(); await w(pg, 1500); };
  const tenants = pg => pg.$$eval('#idmp-login-clients .nm', e => e.map(x => x.textContent.trim()));
  // per table: rows in all, rows of companies >= 17, and a hash of those company rows (order-free)
  const census = pg => pg.evaluate(() => {
    const db = window.__idmpDb, out = {}, tc = new Set(window.IdmpSession.clientTables(db));
    db.exec("SELECT name FROM sqlite_master WHERE type='table'")[0].values.forEach(([t]) => {
      let all; try { all = db.exec('SELECT COUNT(*) FROM "' + t + '"')[0].values[0][0]; } catch (e) { return; }
      const o = out[t] = { all, own: 0, sig: '' };
      if (!tc.has(t)) return;
      const r = db.exec('SELECT * FROM "' + t + '" WHERE AD_Client_ID>=17'); if (!r.length) return;
      o.own = r[0].values.length;
      const s = r[0].values.map(v => JSON.stringify(v.map(x => x instanceof Uint8Array ? Array.from(x) : x))).sort().join('\n');
      let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; o.sig = String(h); o.cols = r[0].columns; o.rows = s.split('\n');
    });
    return out;
  });
  const bps = pg => pg.evaluate(() => new Promise(res => window.__crud.withSidecar(db => res(((window.__crud.core.listTip(db, 'c_bpartner', 'c_bpartner_id', [], null) || {}).rows || []).map(r => r.value + '|' + r.name).filter(s => /^W-/.test(s))))));
  const createTenant = async (pg, name) => {
    await boot(pg);
    await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('System'))"); await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('System'))"); await pg.click('#idmp-login-ok'); await w(pg, 1500);
    await pg.click('#idmp-search'); await pg.keyboard.type('tenant setup', { delay: 20 }); await w(pg, 800);
    const id = await pg.$$eval('#idmp-gpop .gs-row', e => e.filter(x => x.querySelector('.nm').innerText.trim() === 'Initial Tenant Setup')[0].dataset.menuId);
    await pg.click('#idmp-gpop .gs-row[data-menu-id="' + id + '"] .nm'); await pg.waitForSelector('[data-genesis-create]');
    await pg.fill('[data-genesis-name]', name); await pg.fill('[data-genesis-admin]', 'owner'); await pg.click('[data-genesis-create]');
    await pg.waitForSelector('[data-genesis-enter]', { timeout: 90000 }); await w(pg, 1500);
  };
  const panel = async pg => { await pg.evaluate(() => window.AboutDIY.open('diy')); await w(pg, 500); await pg.click('.adq-segb[data-tab="diy"]').catch(() => {}); await pg.waitForSelector('[data-erp-backup] .persist-ctl'); };
  const readout = pg => pg.$eval('[data-erp-backup] .persist-read', e => e.textContent.replace(/\s+/g, ' '));
  const restoreFile = async (pg, file) => {
    await panel(pg); const was = await readout(pg);
    await pg.setInputFiles('[data-erp-backup] .persist-ctl input[type=file]', file);
    await pg.waitForFunction(t => { const e = document.querySelector('[data-erp-backup] .persist-read'); return e && e.textContent.replace(/\s+/g, ' ') !== t; }, was, { timeout: 60000 });
    await w(pg, 1500); return readout(pg);
  };

  // ── device: create a company, one Business Partner in it, Backup ──
  const A = await device(), pg = A.pg;
  await boot(pg); const seed = await census(pg);
  await createTenant(pg, 'FirstCo');
  const born = await census(pg);
  const grown = Object.keys(born).filter(t => born[t].all !== (seed[t] || { all: 0 }).all);
  const stray = grown.filter(t => born[t].all - (seed[t] || { all: 0 }).all !== born[t].own - (seed[t] || { own: 0 }).own);
  const ownTables = Object.keys(born).filter(t => born[t].own > 0), ownRows = ownTables.reduce((n, t) => n + born[t].own, 0);
  ck('T1', grown.length > 0 && !stray.length, 'birth grew tables=' + grown.length + ' rows-outside-the-company=' + JSON.stringify(stray) + ' companyTables=' + ownTables.length + ' companyRows=' + ownRows);
  await pg.click('[data-genesis-enter]'); await w(pg, 800);
  await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('owner'))"); await w(pg, 700);
  await pg.evaluate(() => { const s = [...document.querySelectorAll('#idmp-login-step2 select')].find(x => [...x.options].some(o => / HQ$/.test(o.text))); if (s) { s.value = [...s.options].find(o => / HQ$/.test(o.text)).value; s.dispatchEvent(new Event('change', { bubbles: true })); } });
  await w(pg, 500); await pg.click('#idmp-login-ok'); await w(pg, 1500);
  await pg.click('#idmp-search'); await pg.keyboard.type('business partner', { delay: 20 }); await w(pg, 800);
  const bid = await pg.$$eval('#idmp-gpop .gs-row', e => e.filter(x => x.querySelector('.nm').innerText.trim() === 'Business Partner')[0].dataset.menuId);
  await pg.click('#idmp-gpop .gs-row[data-menu-id="' + bid + '"] .gs-new'); await w(pg, 1500);
  await pg.fill('#idmp-inline-mount input[data-col="value"]', 'W-001'); await pg.fill('#idmp-inline-mount input[data-col="name"]', 'W-Acme');
  await pg.click('#idmp-toolbar [data-tb="save"]'); await w(pg, 3000);
  await boot(pg);   // started once more with the company in it, as the restored page will be: both sides then hold what a start adds to a company
  const bpBefore = await bps(pg), before = await census(pg);
  await panel(pg);
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('[data-erp-backup] .persist-btn >> nth=0')]);
  const file = path.join(OUT, 'backup.json'); await dl.saveAs(file);
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  const inFile = {}; ((j.tenants && j.tenants.tables) || []).forEach(t => { inFile[t.table] = t.rows.length; });
  const missing = Object.keys(before).filter(t => before[t].own !== (inFile[t] || 0));
  console.log('§W-BKP-FILE ops=' + j.ops.length + ' tenants=' + JSON.stringify(j.tenants ? j.tenants.clients.map(c => c.id + ':' + c.name) : null) + ' bytes=' + fs.statSync(file).size + ' panel="' + await readout(pg) + '"');
  ck('T2', !!j.tenants && !missing.length, 'tables in file=' + Object.keys(inFile).length + ' rows in file=' + Object.values(inFile).reduce((a, b) => a + b, 0) + ' tables that differ=' + missing.length + ' ' + JSON.stringify(missing.slice(0, 6)) + ' bp=' + JSON.stringify(bpBefore));

  // ── a new device (all site data cleared) ──
  await pg.goto(SITE + 'erp/manifest.json');
  const cdp = await A.ctx.newCDPSession(pg); await cdp.send('Storage.clearDataForOrigin', { origin: ORIGIN, storageTypes: 'all' }); await w(pg, 1500);
  await boot(pg); const wiped = await tenants(pg);
  console.log('§W-BKP-WIPED tenants=' + JSON.stringify(wiped));
  const bad = JSON.parse(JSON.stringify(j));
  if (bad.tenants) { const t = bad.tenants.tables.find(x => x.table.toLowerCase() === 'ad_user'); t.rows[0][t.cols.findIndex(c => c.toLowerCase() === 'name')] = 'intruder'; }
  const tr = bad.tenants ? await pg.evaluate(s => window.ErpPersist.restore(s).then(r => ({ ok: r.ok, reason: r.reason || '' })), JSON.stringify(bad)) : { ok: null, reason: 'no company data to alter' };
  const after3 = await census(pg);
  ck('T3', tr.ok === false && Object.values(after3).every(o => o.own === 0), 'altered company row restore ok=' + tr.ok + ' reason="' + tr.reason + '"');

  const said = await restoreFile(pg, file);
  await boot(pg); const listed = await tenants(pg), restored = await census(pg), bpAfter = await bps(pg);
  const differ = Object.keys(before).filter(t => before[t].own > 0 && (!restored[t] || restored[t].own !== before[t].own || restored[t].sig !== before[t].sig));
  // a differing table says HOW: rows gone, rows new, and for the first pairs the columns whose value changed
  differ.forEach(t => { const b = before[t], r = restored[t] || { own: 0, rows: [], cols: [] }, R = new Set(r.rows), B = new Set(b.rows), gone = b.rows.filter(x => !R.has(x)), fresh = (r.rows || []).filter(x => !B.has(x));
    const pair = gone.slice(0, 3).map(g => { const v = JSON.parse(g), key = b.cols.findIndex(c => c.toLowerCase() === t.toLowerCase() + '_id'), m = key >= 0 && fresh.map(f => JSON.parse(f)).find(f => f[key] === v[key]); return m ? b.cols.map((c, i) => [c, v[i], m[r.cols.indexOf(c)]]).filter(x => x[1] !== x[2]) : 'no row with its id'; });
    console.log('§W-BKP-DIFF table=' + t + ' own before=' + b.own + ' after=' + r.own + ' gone=' + gone.length + ' new=' + fresh.length + ' colsNew=' + JSON.stringify(r.cols.filter(c => !b.cols.includes(c))) + ' pairs=' + JSON.stringify(pair).slice(0, 700) + ' firstGone=' + String(gone[0]).slice(0, 260) + ' firstNew=' + String(fresh[0]).slice(0, 260)); });
  console.log('§W-BKP-PANEL "' + said + '"');
  ck('T4', !wiped.includes('FirstCo') && listed.includes('FirstCo') && ownRows > 0 && !differ.length && bpBefore.length === 1 && JSON.stringify(bpAfter) === JSON.stringify(bpBefore),
    'wiped=' + !wiped.includes('FirstCo') + ' listedAfter=' + listed.includes('FirstCo') + ' companyTables differ=' + differ.length + ' ' + JSON.stringify(differ.slice(0, 6)) + ' bp before=' + JSON.stringify(bpBefore) + ' after=' + JSON.stringify(bpAfter));

  await pg.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('FirstCo'))"); await w(pg, 500);
  const users = await pg.$$eval('#idmp-login-users .idmp-login-user .nm', e => e.map(x => x.textContent.trim()));
  await pg.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('owner'))"); await w(pg, 700); await pg.click('#idmp-login-ok'); await w(pg, 2000);
  const who = await pg.evaluate(() => (document.body.innerText.match(/owner@[^\n]*/) || [''])[0]);
  ck('T4B', users.includes('owner') && /owner@FirstCo/.test(who), 'sign-in users=' + JSON.stringify(users) + ' signed in as "' + who + '"');

  // ── an old-format backup (op-log only) on a new device ──
  const old = JSON.parse(JSON.stringify(j)); delete old.tenants; delete old.data_sig;
  const oldFile = path.join(OUT, 'old.json'); fs.writeFileSync(oldFile, JSON.stringify(old));
  const B = await device(); await boot(B.pg);
  const saidOld = await restoreFile(B.pg, oldFile);
  ck('T5', /INCOMPLETE/.test(saidOld) && !/^Restored/.test(saidOld) && /compan/i.test(B.dialogs.join(' ')), 'panel="' + saidOld + '" confirm="' + B.dialogs.join(' ').slice(0, 160) + '"');

  // ── a device where another company already holds the id ──
  const C = await device(); await createTenant(C.pg, 'OtherCo');
  const saidC = await restoreFile(C.pg, file);
  const cRows = await C.pg.evaluate(() => window.__idmpDb.exec('SELECT Name FROM AD_Client WHERE AD_Client_ID>=17')[0].values.map(v => v[0]));
  ck('T6', /REJECTED/.test(saidC) && JSON.stringify(cRows) === '["OtherCo"]', 'panel="' + saidC + '" companies=' + JSON.stringify(cRows));

  ck('ERR', !errs.length, 'pageerrors=' + JSON.stringify(errs.slice(0, 4)));
  console.log('§W-ERP-BACKUP-TENANT pass=' + pass + ' fail=' + fail + ' verdict=' + (fail ? 'FAIL' : ver && !ver.ok ? 'INCONCLUSIVE' : 'PASS') + (ver ? ' site=live cache=' + ver.cache + ' commit=' + ver.sha : ''));
  await br.close(); server.close(); fs.rmSync(OUT, { recursive: true, force: true }); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('§W-ERP-BACKUP-TENANT verdict=FAIL threw ' + e.stack); process.exit(1); });
