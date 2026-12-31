// ⚠ DO NOT REMOVE — Scope guard
// Scope: W-ERP-FIRST-SETUP — the "set up a brand-new ERP from scratch" journey a first-time Odoo / iDempiere user
//   expects, EXECUTED step by step in a real headless browser (software rendering, --disable-gpu) over the served
//   bundle. Spec + the checklist this judges: bim-compiler prompts/ERP_FIRST_SETUP_GUIDE.md §FS1 (S01..S26).
//   THE ISSUE this test proves/disproves, per step: can a new user do THIS step today, measured by a value
//   (record count, option count, §-line, status text) — never by a screenshot. Each step prints exactly one
//     §FIRST-SETUP step=Sxx verdict=VERIFIED|GAP|INCONCLUSIVE claim="…" evidence=…
//   and is compared with the spec's pinned EXPECT verdict. A step that changed either way prints DRIFT and the
//   run exits 1 — so a fixed gap and a regressed step are both LOUD (PRIMAL LAW §4: a vacuous population prints
//   INCONCLUSIVE, never VERIFIED).
// §-log first — READ tests/poc_erp_first_setup_live.log (verdicts) and tests/poc_erp_first_setup_live.page.log
//   (every console line the page printed) before any conclusion. Exit code is not evidence.
// LIVE_URL ('1' = the public site) drives the released ERP instead of this tree (bim-compiler prompts/BETA_LANE.md §LIVE-CHECKS): says the version (§LIVE_VERSION)
//   and prints one line per check-sheet row E1..E7 from its own steps. The two source markers below are still read from this tree (the live files are minified). Unset: as before.
// Run:  node tests/poc_erp_first_setup_live.js        (cwd = bim-ootb/erp; serves the REPO ROOT so ../common resolves)
'use strict';
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright'));
const http = require('http'), fs = require('fs'), path = require('path');
const { liveBase, liveVersion } = require('../../witness_kit/live'), LIVE = liveBase();

const REPO = path.join(__dirname, '..', '..');
const LOGF = path.join(__dirname, 'poc_erp_first_setup_live.log');
const PAGELOGF = path.join(__dirname, 'poc_erp_first_setup_live.page.log');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream',
  '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.zip': 'application/zip' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  fs.readFile(path.join(REPO, p), (e, buf) => {
    if (e) { res.writeHead(404); res.end('404 ' + p); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Content-Length': buf.length }); res.end(buf);
  });
});

// The spec's pinned verdicts (ERP_FIRST_SETUP_GUIDE.md §FS1 "Exp." column). V/G/I. Change ONLY with the spec.
const EXPECT = { S01: 'V', S02: 'V', S03: 'V', S04: 'V', S05: 'V', S05b: 'V', S06: 'V', S07: 'V', S08: 'G', S09: 'G', S10: 'V', S10b: 'V',
  S11: 'V', S11b: 'V', S12: 'V', S13: 'V', S14: 'V', S15: 'V', S15b: 'V', S16: 'V', S16b: 'V', S16c: 'V', S17: 'V', S18: 'V', S19: 'V', S20: 'V', S20b: 'V', S21: 'V',
  S22: 'V', S23: 'V', S24: 'G', S24b: 'V', S24c: 'V', S25a: 'V', S25b: 'V', S26: 'V' };
// FIX-A (§FS2) flips S08 + S09 to V. The witness reads which genesis it is judging from the served file itself.
// FS-1 (§FS2c) pinned S07 + S15 to V: the born tenant carries MSetup's 42 doc types (MSetup.java:710-831).
// FS-5 (§FS2d) pinned S14 to V: FK pickers carry MRole.addAccessSQL's client clause (MLookupFactory.java:270).
// FS-6 (§FS2e) pinned S17 to V: CalloutOrder.product derives price/UOM/tax on a session-created order, by value.
// FS-7 (§FS2f) pinned S20 to V: a session-typed order's Complete runs MOrder.completeIt's fan-out rule (two arms).
// FS-9 (§FS2i) pinned S24b to V: a TableDir process parameter is a client-scoped picker.
// FS-8 (§FS2h) pinned S11b to V: the commit refold is idempotent; the grid == a reload's count.
// FS-18 (§FS2p) pinned S05b to V: a tenant from the user's CoA file; the file's chart + key map, a missing key refused.
// FS-17 (§FS2o) pinned S26 to V: Backup → wipe → tampered copy rejected → Restore round-trips (ops, tip, BPs).
// FS-16 (§FS2n) pinned S25b to V: CSV → loader → I_BPartner → ImportBPartner → BPs == the CSV.
// FS-15 (§FS2m) pinned S20b to V: the POS order's invoice + shipment are readable and posted; facts == oracle.
// FS-14 (§FS2l) pinned S24c to V: Aging buckets == the re-derived oracle at two statement dates; vacuity control INCONCLUSIVE.
// FS-13 (§FS2k) pinned S10b to V: the Location editor commits a C_Location; the customer's order header then saves.
// FS-12 (§FS2j) pinned S15b to V: a NEW tenant's order prices its line from the setup price list and completes.
// §GT (ERP_IDEMPIERE_UX_PARITY.md §GT.3) pinned S16b + S16c to V: an unsaved header autosaves on the Line tab; the Line tab
//   counts ONLY its order's rows (per-row c_order_id via the §GT-SNAP seam) — closes the scope-blind newOrder() path (§MD).
// FS-2/3/4 (§FS2g) pinned S04, S06, S12, S13 to V: currency choice (MYR picked + asserted), 12 periods, tax category, payment term.

const OUT = [];
const say = (s) => { OUT.push(s); console.log(s); };
const RES = [];
function step(id, verdict, claim, evidence) {
  const v = { V: 'VERIFIED', G: 'GAP', I: 'INCONCLUSIVE' }[verdict];
  RES.push({ id, verdict, claim, evidence });
  say('§FIRST-SETUP step=' + id + ' verdict=' + v + ' claim="' + claim + '" evidence=' + String(evidence).replace(/\s+/g, ' ').slice(0, 420));
}

const PAGELOG = [], ERRS = [];
const since = (n, re) => PAGELOG.slice(n).filter(l => re.test(l));
const last = (n, re) => since(n, re).pop() || '';

async function q(page, sql) {
  return page.evaluate(s => { try { const r = window.__idmpDb.exec(s); return r.length ? r[0].values : []; } catch (e) { return 'ERR ' + e.message; } }, sql);
}
async function one(page, sql) { const r = await q(page, sql); return Array.isArray(r) && r.length ? r[0][0] : r; }
const { showAllRows } = require('./legacy_open.js');   // a window opens as legacy opens it (Find first / a New record / current rows only): what a user presses to reach all its rows
async function status(page) { return page.$eval('#idmp-recinfo-link', e => e.textContent).catch(() => ''); }   // the record counter of the path row, BreadCrumb: "[ *3/18 ]"
async function opts(page, col) {
  return page.$$eval('#idmp-inline-mount select[data-col="' + col + '"] option', o => o.map(x => ({ v: x.value, t: x.text }))).catch(() => []);
}
async function openWin(page, base, login, win) {
  await page.goto(base + '/idempiere.html?login=' + encodeURIComponent(login) + '&window=' + win, { waitUntil: 'load' });
  await page.waitForSelector('#idmp-toolbar [data-tb="new"]', { timeout: 20000 });
  await page.waitForTimeout(900);
}
async function clickNew(page) {
  await page.click('#idmp-toolbar [data-tb="new"]');
  await page.waitForSelector('#idmp-inline-mount .cfrow', { timeout: 10000 });
  await page.waitForTimeout(700);
}
async function save(page) { await page.click('#idmp-toolbar [data-tb="save"]'); await page.waitForTimeout(1400); }
async function setSel(page, col, val) { await page.selectOption('#idmp-inline-mount select[data-col="' + col + '"]', String(val)); await page.waitForTimeout(250); }
async function fillBlur(page, col, val) {
  const loc = page.locator('#idmp-inline-mount input[data-col="' + col + '"]').first();
  await loc.fill(String(val)); await loc.blur().catch(() => {}); await page.waitForTimeout(250);
}
const recCount = (s) => { const m = /\d+\/(\d+)/.exec(s || ''); return m ? Number(m[1]) : null; };
const tipOf = (page, table, id) => page.evaluate(([t, i]) => new Promise(res => {
  const c = window.__crud; if (!c || !c.readTip) return res('no-crud');
  const f = () => { try { res(c.readTip(t, i)); } catch (e) { res('ERR ' + e.message); } };
  if (typeof c.withSidecar === 'function') c.withSidecar(f); else f();
}), [table, id]);

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = LIVE ? LIVE + 'erp' : 'http://localhost:' + server.address().port + '/erp';
  const site = LIVE ? await liveVersion(LIVE, 'erp') : null; if (site) say(site.line);
  const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu'] });   // software rendering ONLY
  const page = await require('./pin_tree.js')(browser.newPage({ viewport: { width: 1400, height: 900 } }));
  page.on('console', m => PAGELOG.push(m.text()));
  page.on('pageerror', e => { ERRS.push(String(e)); PAGELOG.push('PAGEERR ' + e); });
  page.on('dialog', async d => { PAGELOG.push('DIALOG ' + d.message()); await d.accept(); });
  const seedBytes = { n: null };
  page.on('response', r => { if (/\/erp\/ad_seed\.db/.test(r.url())) seedBytes.n = Number(r.headers()['content-length'] || 0) || null; });
  const genesisSrc = fs.readFileSync(path.join(REPO, 'erp', 'genesis.js'), 'utf8');
  const fixA = /FIX-A/.test(genesisSrc);
  say('§W-ERP-FIRST-SETUP start served=' + REPO + ' genesis FIX-A=' + (fixA ? 'present' : 'absent') + ' gpu=disabled');
  if (fixA) { EXPECT.S08 = 'V'; EXPECT.S09 = 'V'; }
  const fixB = /FS2 FIX-B/.test(fs.readFileSync(path.join(REPO, 'erp', 'idempiere.html'), 'utf8'));
  say('§W-ERP-FIRST-SETUP trial-balance FIX-B=' + (fixB ? 'present' : 'absent'));
  if (fixB) EXPECT.S24 = 'V';

  // ── S01 first load ───────────────────────────────────────────────────────────────────────────────────────────
  try {
    await page.goto(base + '/idempiere.html', { waitUntil: 'networkidle' });
    await page.evaluate(() => new Promise(r => { const q = indexedDB.deleteDatabase('erp_cache'); q.onsuccess = q.onerror = q.onblocked = () => r(); }));
    seedBytes.n = null;
    const n0 = PAGELOG.length;
    await page.goto(base + '/idempiere.html', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !!window.__idmpDb, null, { timeout: 30000 });
    for (let i = 0; i < 240 && !last(n0, /§IDEMPIERE boot db=/); i++) await page.waitForTimeout(250);   // the network falls silent before the page has finished starting
    const boot = last(n0, /§IDEMPIERE boot db=/);
    step('S01', /db=network/.test(boot) && seedBytes.n > 1e6 ? 'V' : 'I', 'a cold first load fetches the ERP data file and boots',
      'seedBytes=' + seedBytes.n + ' (' + (seedBytes.n / 1048576).toFixed(1) + ' MiB) ' + boot);
  } catch (e) { step('S01', 'I', 'first load', 'harness: ' + e.message); }

  // ── S02 login model ──────────────────────────────────────────────────────────────────────────────────────────
  try {
    await page.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 20000 });
    const tenants = await page.$$eval('#idmp-login-clients .nm', e => e.map(x => x.textContent.trim()));
    await page.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('System'))");
    await page.waitForSelector('#idmp-login-step1:visible', { timeout: 8000 });
    const users = await page.$$eval('#idmp-login-users .nm', e => e.map(x => x.textContent.trim()));
    await page.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('System'))");
    await page.waitForSelector('#idmp-login-step2:visible', { timeout: 8000 });
    const step2 = (await page.$eval('#idmp-login-step2', e => e.innerText)).replace(/\s+/g, ' ');
    step('S02', tenants.length >= 2 && users.length >= 1 && /ROLE/i.test(step2) ? 'V' : 'G',
      'login walks tenant -> user -> role/organisation', 'tenants=' + tenants.length + '[' + tenants.join(',') + '] users(System)=' + users.length + ' step2="' + step2.slice(0, 120) + '"');
  } catch (e) { step('S02', 'I', 'login model', 'harness: ' + e.message); }

  // ── S03..S07 create a new company (System → Initial Tenant Setup) ──────────────────────────────────────────────
  let CID = null;
  const NAME = 'FirstCo', ADMIN = 'owner';
  try {
    await page.click('#idmp-login-ok');
    await page.waitForFunction(() => document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0, null, { timeout: 10000 });
    await page.click('#idmp-search'); await page.keyboard.type('import file loader', { delay: 20 }); await page.waitForTimeout(900);   // found by name, as a person does; the menu tree folds
    await page.click("#idmp-gpop .gs-row:has(.nm:text-is('Import File Loader')) .nm", { timeout: 6000 });
    await page.waitForSelector('[data-imp-file]', { timeout: 8000 });
    await page.selectOption('[data-imp-format]', { label: 'Example BPartner → I_BPartner' }).catch(() => {});
    await page.setInputFiles('[data-imp-file]', { name: 'bp.csv', mimeType: 'text/csv', buffer: Buffer.from(CSV.join('\n') + '\n') });
    await page.waitForTimeout(800);
    const preview = last(n0, /§IMPLOADER preview/);
    await page.click('[data-imp-save]'); await page.waitForTimeout(1800);
    const saved = last(n0, /§IMPLOADER saved/);
    await page.goto(base + '/idempiere.html?login=GardenAdmin&window=172', { waitUntil: 'load' }); await page.waitForTimeout(1500); await showAllRows(page);
    const after = recCount(await status(page));
    n0 = PAGELOG.length;
    const runImport = async () => {
      const m0 = PAGELOG.length;
      await page.goto(base + '/idempiere.html?login=GardenAdmin&process=194', { waitUntil: 'load' }); await page.waitForTimeout(2000);
      await page.selectOption('[data-proc-param="AD_Client_ID"]', '11').catch(() => {});
      await page.selectOption('[data-proc-param="IsValidateOnly"]', 'N').catch(() => {});
      await page.click('button[data-proc-run]').catch(() => {}); await page.waitForTimeout(2500);
      return { imp: last(m0, /§IMPORT-BP /), commit: last(m0, /§PROC-COMMIT proc=194/) };
    };
    const R1 = await runImport();
    const bpsTip = await page.evaluate(() => { const c = window.__crud; const sdb = c.kernelDb(); const g = (t) => ((c.core.listTip(sdb, t, t + '_id', [], null) || {}).rows || []);
      return { bp: g('c_bpartner'), bpl: g('c_bpartner_location'), loc: g('c_location'), usr: g('ad_user'), stg: g('i_bpartner') }; });
    const regionId = {}; for (const w of WANT) regionId[w.region] = Number(await one(page, "SELECT C_Region_ID FROM C_Region WHERE C_Country_ID=100 AND Name='" + w.region + "'"));
    const checks = WANT.map(w => {
      const bp = bpsTip.bp.find(b => b.value === w.value);
      const bpl = bp && bpsTip.bpl.find(x => String(x.c_bpartner_id) === String(bp.c_bpartner_id));
      const loc = bpl && bpsTip.loc.find(x => String(x.c_location_id) === String(bpl.c_location_id));
      const usr = bp && bpsTip.usr.find(x => String(x.c_bpartner_id) === String(bp.c_bpartner_id));
      return !!(bp && bp.name === w.value && Number(bp.ad_client_id) === 11 && loc && loc.address1 === w.address1 && loc.city === w.city && loc.postal === w.postal &&
        Number(loc.c_country_id) === 100 && Number(loc.c_region_id) === regionId[w.region] && usr && usr.name === w.contact);
    });
    const stgDone = bpsTip.stg.filter(r => r.i_isimported === 'Y' && WANT.some(w => w.value === r.value)).length;
    const R2 = await runImport();                                             // NEGATIVE CONTROL: nothing left to import
    const ins = (l) => Number((/inserted=(\d+)/.exec(l || '') || [])[1]), errs = (l) => Number((/errors=(\d+)/.exec(l || '') || [])[1]);
    say('§S25b-DETAIL preview=' + preview.slice(0, 120) + ' | ' + saved.slice(0, 120) + ' | window172 ' + before + '->' + after + ' | run1 ' + R1.imp.slice(0, 160) + ' ' + R1.commit.slice(0, 90) +
      ' | perRow=' + JSON.stringify(checks) + ' stagingImported=' + stgDone + ' | run2 ' + R2.imp.slice(0, 120));
    step('S25b', /rows=3 committed=true/.test(saved) && after === (before || 0) + 3 && ins(R1.imp) === 3 && errs(R1.imp) === 0 && /committed=true/.test(R1.commit) &&
      checks.every(Boolean) && stgDone === 3 && ins(R2.imp) === 0 ? 'V' : 'G',
      'a CSV goes through the Import File Loader into Import Business Partner and becomes business partners',
      'loaded=' + (/rows=(\d+)/.exec(saved) || [])[1] + ' window172 ' + before + '->' + after + ' import ' + R1.imp.slice(13, 120) + ' perRow=' + JSON.stringify(checks) +
      ' stagingImported=' + stgDone + ' rerun inserted=' + ins(R2.imp));
  } catch (e) { step('S25a', 'I', 'import', 'harness: ' + e.message); }

  // ── S26 backup ───────────────────────────────────────────────────────────────────────────────────────────────
  // FS-17 (§FS2o): Backup through the UI → the file's ops == the live kernel_ops; WIPE the sidecar (proven: 0 ops); a TAMPERED copy
  //   is rejected and adopts nothing (negative control); Restore through the UI → same op count, same tip, same session BPs.
  const sideState = () => page.evaluate(() => new Promise(res => { const c = window.__crud; if (!c || !c.withSidecar) return res(null);
    c.withSidecar(async (db) => { if (!db) return res({ ops: 0, tip: null, bps: [] }); const n = db.exec('SELECT COUNT(*) FROM kernel_ops'); let tip = null;
      try { const v = await window.KernelOps.verifyChain(db); tip = v && v.tip; } catch (e) {}
      const r = c.core.listTip(db, 'c_bpartner', 'c_bpartner_id', [], null); res({ ops: n.length ? n[0].values[0][0] : 0, tip, bps: ((r && r.rows) || []).map(x => x.c_bpartner_id).sort() }); }); }));
  const openDiy = async () => { await page.evaluate(() => window.AboutDIY && window.AboutDIY.open()); await page.waitForTimeout(400);
    await page.click('.adq-segb[data-tab="diy"]').catch(() => {}); await page.waitForTimeout(600); };
  try {
    await page.goto(base + '/idempiere.html?login=GardenAdmin', { waitUntil: 'load' }); await page.waitForTimeout(2500);
    const has = await page.evaluate(() => !!(window.ErpPersist && window.ErpPersist.backup));
    let S0 = await sideState();
    await openDiy();
    const mounted = await page.$$eval('[data-erp-backup] .persist-ctl', e => e.length).catch(() => 0);
    let n0 = PAGELOG.length;
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click('[data-erp-backup] .persist-btn')]);
    const snapTxt = fs.readFileSync(await dl.path(), 'utf8'), snap = JSON.parse(snapTxt);
    const bLine = last(n0, /§INTEG-WIRE-B backup/);
    const S0b = await sideState(); if (S0b && S0b.tip === snap.tip) S0 = S0b;   // the page may write a row of its own (sign-in) between the reading and the backup: the state judged is the one the file was made from, or none
    // WIPE — delete the sidecar store from a same-origin page with no ERP loaded, then prove it is empty.
    await page.goto(base + '/manifest.json', { waitUntil: 'load' });
    const wiped = await page.evaluate(() => new Promise(r => { const q = indexedDB.deleteDatabase('glassbowl_kernel_ops'); q.onsuccess = () => r('ok'); q.onerror = () => r('err'); q.onblocked = () => r('blocked'); }));
    await page.goto(base + '/idempiere.html?login=GardenAdmin', { waitUntil: 'load' }); await page.waitForTimeout(2500);
    const S1 = await sideState();   // a sign-in writes rows of its own now (session, preferences), so an emptied browser is not at 0: none of MY work may be in it
    // NEGATIVE CONTROL — one op's parameters altered: restore must REJECT and adopt nothing.
    const bad = JSON.parse(snapTxt); const k = bad.ops.findIndex(o => o.op_type === 'CRUD_CREATE');
    if (k >= 0) { const prm = JSON.parse(bad.ops[k].parameters); prm.fields = Object.assign({}, prm.fields, { name: 'TAMPERED' }); bad.ops[k].parameters = JSON.stringify(prm); }
    const neg = await page.evaluate((b) => window.ErpPersist.restore(b).then(r => ({ ok: r.ok, tipOk: r.tipOk, sigOk: r.sigOk, reason: r.reason })).catch(e => ({ err: e.message })), bad);
    const S1b = await sideState();
    await openDiy();
    n0 = PAGELOG.length;
    await page.setInputFiles('[data-erp-backup] .persist-ctl input[type=file]', { name: 'erp-backup.json', mimeType: 'application/json', buffer: Buffer.from(snapTxt) });
    for (let i = 0; i < 40 && !since(n0, /§INTEG-WIRE-B restored|restore validate tipMatch=false/).length; i++) await page.waitForTimeout(250);
    const rLine = last(n0, /§INTEG-WIRE-B restore validate/), restored = last(n0, /§INTEG-WIRE-B restored/);
    const S2 = await sideState();
    await page.waitForTimeout(800);                                             // let the restore's persist() land
    await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(2500);
    const S3 = await sideState();                                               // the restored books survive a reload
    const ok = S3 && S3.ops === S0.ops && S3.tip === S0.tip && JSON.stringify(S3.bps) === JSON.stringify(S0.bps) && has && mounted === 1 && snap.ops.length === S0.ops && snap.tip === S0.tip && S0.ops > 0 && wiped === 'ok' && S1.tip !== S0.tip && S1.bps.length === 0 &&
      neg && neg.ok === false && S1b.tip === S1.tip && S1b.bps.length === 0 && /tipMatch=true sigValid=true/.test(rLine) && !!restored && S2.ops === S0.ops && S2.tip === S0.tip &&
      JSON.stringify(S2.bps) === JSON.stringify(S0.bps) && S0.bps.length > 0;
    say('§S26-DETAIL before=' + JSON.stringify({ ops: S0.ops, tip: S0.tip && S0.tip.slice(0, 12), bps: S0.bps.length }) + ' file={ops:' + snap.ops.length + ',tip:' + String(snap.tip).slice(0, 12) + ',fp:' + snap.fp + '} wipe=' + wiped +
      ' afterWipe=' + S1.ops + ' tampered=' + JSON.stringify(neg) + ' afterTamper=' + S1b.ops + ' | ' + rLine.slice(0, 120) + ' | after=' + JSON.stringify({ ops: S2.ops, tip: S2.tip && S2.tip.slice(0, 12), bps: S2.bps.length }) + ' | afterReload=' + JSON.stringify(S3 && { ops: S3.ops, tip: S3.tip && S3.tip.slice(0, 12), bps: S3.bps.length }));
    step('S26', ok ? 'V' : (has ? 'G' : 'G'), 'a signed backup / restore of my company is offered on the ERP page and round-trips',
      'ErpPersist=' + has + ' control=' + mounted + ' backupOps=' + snap.ops.length + '/' + S0.ops + ' wipe→' + S1.ops + ' tamper=' + (neg && neg.ok === false ? 'REJECTED(' + (neg.tipOk === false ? 'tip' : 'sig') + ')' : JSON.stringify(neg)) +
      ' restoreOps=' + S2.ops + ' reloadOps=' + (S3 && S3.ops) + ' tipEqual=' + (S2.tip === S0.tip) + ' bpsEqual=' + (JSON.stringify(S2.bps) === JSON.stringify(S0.bps)) + ' (' + S0.bps.length + ') ' + bLine.slice(0, 80));
  } catch (e) { step('S26', 'I', 'backup', 'harness: ' + e.message); }

  // ── S05b own chart of accounts (FS-18, spec §FS2p) — a SECOND tenant from iDempiere's own AccountingUS.csv subset. ─────────
  //    ORACLE from the file, parsed HERE (csv rows with a Default_Account): distinct Values = the chart; each required key →
  //    that line's Value. NEGATIVE CONTROL first: the file minus its C_RECEIVABLE_ACCT line must be refused, creating nothing.
  try {
    const coaTxt = fs.readFileSync(path.join(__dirname, 'fixtures', 'coa_small_AccountingUS.csv'), 'utf8');
    const csvRow = (l) => { const o = []; let c = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"') q = false; else c += ch; } else if (ch === '"') q = true; else if (ch === ',') { o.push(c); c = ''; } else c += ch; } o.push(c); return o; };
    const fileLines = coaTxt.split(/\r?\n/).filter(l => l.trim() && !l.startsWith('[')).map(csvRow).filter(r => (r[7] || '').trim());
    const keyVal = {}; fileLines.forEach(r => { keyVal[r[7].trim().toUpperCase()] = r[0].trim(); });
    const distinct = new Set(fileLines.map(r => r[0].trim())).size;
    const reqKeys = await q(page, "SELECT upper(c.ColumnName), t.TableName FROM AD_Column c JOIN AD_Table t ON t.AD_Table_ID=c.AD_Table_ID WHERE t.TableName IN ('C_AcctSchema_GL','C_AcctSchema_Default') AND c.AD_Reference_ID=25 AND c.IsActive='Y'");
    const openWizard = async () => {
      await page.goto(base + '/idempiere.html', { waitUntil: 'load' });
      await page.waitForFunction(() => document.querySelector('#idmp-login-clients') && document.querySelector('#idmp-login-clients').children.length > 0, null, { timeout: 20000 });
      await page.click("#idmp-login-clients .idmp-login-user:has(.nm:text-is('System'))"); await page.waitForSelector('#idmp-login-step1:visible', { timeout: 8000 });
      await page.click("#idmp-login-users .idmp-login-user:has(.nm:text-is('System'))"); await page.waitForSelector('#idmp-login-step2:visible', { timeout: 8000 });
      await page.click('#idmp-login-ok');
      await page.waitForFunction(() => document.querySelector('#idmp-tree') && document.querySelector('#idmp-tree').children.length > 0, null, { timeout: 10000 });
      await page.evaluate(() => document.querySelectorAll('#idmp-tree .idmp-row:not(.leaf)').forEach(r => { if (!r.parentElement.classList.contains('open')) r.click(); }));
      await page.click("#idmp-tree .idmp-row.leaf:has(.nm:text-is('Initial Tenant Setup'))", { timeout: 6000 });
      await page.waitForSelector('[data-genesis-create]', { timeout: 8000 });
    };
    const bad = coaTxt.split(/\r?\n/).filter(l => !/"C_RECEIVABLE_ACCT"/.test(l)).join('\n');
    await openWizard();
    await page.fill('[data-genesis-name]', 'CoaBadCo'); await page.fill('[data-genesis-admin]', 'coabad');
    await page.selectOption('[data-genesis-coa]', 'file');
    await page.setInputFiles('[data-genesis-coafile]', { name: 'coa_bad.csv', mimeType: 'text/csv', buffer: Buffer.from(bad) }); await page.waitForTimeout(600);
    await page.click('[data-genesis-create]'); await page.waitForTimeout(1500);
    const badMsg = await page.$eval('[data-genesis-error]', e => e.textContent).catch(() => '');
    const badClient = Number(await one(page, "SELECT COUNT(*) FROM AD_Client WHERE Name='CoaBadCo'"));
    await openWizard();
    await page.fill('[data-genesis-name]', 'CoaCo'); await page.fill('[data-genesis-admin]', 'coaowner');
    await page.selectOption('[data-genesis-coa]', 'file');
    let n0 = PAGELOG.length;
    await page.setInputFiles('[data-genesis-coafile]', { name: 'coa_small_AccountingUS.csv', mimeType: 'text/csv', buffer: Buffer.from(coaTxt) }); await page.waitForTimeout(600);
    await page.click('[data-genesis-create]');
    await page.waitForSelector('[data-genesis-enter]', { timeout: 25000 });
    const CID2 = Number(await one(page, "SELECT AD_Client_ID FROM AD_Client WHERE Name='CoaCo'"));
    const evN = Number(await one(page, 'SELECT COUNT(*) FROM C_ElementValue WHERE AD_Client_ID=' + CID2));
    let wrong = [], checked = 0;
    for (const [k, tbl] of (Array.isArray(reqKeys) ? reqKeys : [])) {
      const v = await one(page, 'SELECT ev.Value FROM ' + tbl + ' d JOIN C_ValidCombination vc ON vc.C_ValidCombination_ID=d.' + k + ' JOIN C_ElementValue ev ON ev.C_ElementValue_ID=vc.Account_ID WHERE d.AD_Client_ID=' + CID2);
      checked++; if (String(v) !== String(keyVal[k])) wrong.push(k + ':' + v + '≠' + keyVal[k]);
    }
    say('§S05b-DETAIL ' + since(n0, /§GENESIS-COA/).join(' | ').slice(0, 300) + ' | wrongKeys=' + JSON.stringify(wrong.slice(0, 8)));
    step('S05b', CID2 >= 17 && evN === distinct && distinct === 53 && checked === (reqKeys.length || -1) && checked > 0 && !wrong.length &&
      /Account not defined: C_RECEIVABLE_ACCT/.test(badMsg) && badClient === 0 ? 'V' : 'G',
      'Initial Tenant Setup can load your own chart of accounts file (iDempiere AccountingUS format)',
      'client=' + CID2 + ' C_ElementValue=' + evN + ' (file distinct values ' + distinct + ', rows ' + fileLines.length + ') requiredKeys checked=' + checked + ' wrong=' + wrong.length +
      ' | negative (no C_RECEIVABLE_ACCT): "' + String(badMsg).slice(0, 80) + '" clientsCreated=' + badClient);
  } catch (e) { step('S05b', 'I', 'own chart of accounts', 'harness: ' + e.message); }

  // ── verdict ──────────────────────────────────────────────────────────────────────────────────────────────────
  const cnt = { V: 0, G: 0, I: 0 }; RES.forEach(r => cnt[r.verdict]++);
  const drift = RES.filter(r => EXPECT[r.id] && EXPECT[r.id] !== r.verdict);
  const missing = Object.keys(EXPECT).filter(k => !RES.some(r => r.id === k));
  say('\n§W-ERP-FIRST-SETUP summary steps=' + RES.length + ' VERIFIED=' + cnt.V + ' GAP=' + cnt.G + ' INCONCLUSIVE=' + cnt.I +
    ' pageErrors=' + ERRS.length + (ERRS.length ? ' first="' + ERRS[0].slice(0, 120) + '"' : ''));
  drift.forEach(r => say('§FIRST-SETUP DRIFT step=' + r.id + ' expected=' + EXPECT[r.id] + ' got=' + r.verdict));
  missing.forEach(k => say('§FIRST-SETUP DRIFT step=' + k + ' expected=' + EXPECT[k] + ' got=NOT-RUN'));
  const ok = !drift.length && !missing.length;
  say(ok ? '🟢 W-ERP-FIRST-SETUP PASS — every step matches the spec\'s pinned verdict (' + cnt.V + ' verified, ' + cnt.G + ' named gaps)'
         : '🔴 W-ERP-FIRST-SETUP DRIFT — ' + (drift.length + missing.length) + ' step(s) differ from the spec; read the lines above');
  if (site) {   // the sheet's rows, each from the steps that do it; a step not run or not judged is never a pass
    const ROWS = { E1: ['S02'], E2: ['S03', 'S05', 'S06', 'S07'], E3: ['S10', 'S11', 'S11b'], E4: ['S16', 'S19', 'S21'], E5: ['S22'], E6: ['S23', 'S24'], E7: ['S26'] };
    for (const row of Object.keys(ROWS)) {
      const got = ROWS[row].map(id => { const r = RES.filter(x => x.id === id).pop(); return [id, r ? r.verdict : 'I']; });
      const v = got.some(g => g[1] === 'G') ? 'FAIL' : got.some(g => g[1] === 'I') || !site.ok ? 'INCONCLUSIVE' : 'PASS';
      say('§BETA_' + row + ' verdict=' + v + ' steps=' + got.map(g => g[0] + ':' + { V: 'VERIFIED', G: 'GAP', I: 'INCONCLUSIVE' }[g[1]]).join(',') + ' site=live cache=' + site.cache + ' commit=' + site.sha);
    }
  }
  fs.writeFileSync(LOGF, OUT.join('\n') + '\n'); fs.writeFileSync(PAGELOGF, PAGELOG.join('\n') + '\n');
  await browser.close(); server.close();
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error('test error', e); try { fs.writeFileSync(LOGF, OUT.join('\n') + '\nHARNESS ERROR ' + e.stack + '\n'); } catch (_) {} server.close(); process.exit(2); });
