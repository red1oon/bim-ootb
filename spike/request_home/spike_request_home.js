// ⚠ DO NOT REMOVE — SPIKE spike/request_home (scratch, never merged). READ THE LOG (spike/request_home/spike_request_home.log) after every run; the exit code is not evidence.
// QUESTION: can the VIEWER page (ERP page closed) (a) read Requests as the ERP shows them (base + signed tip from IndexedDB glassbowl_kernel_ops/ops) and (b) write them through the SAME signed
//   commit funnel (crud_overlay.applyOpGroup -> _withFreshSide -> KernelOps.commitGroup -> _sidePersist) so that a reloaded ERP page shows the change with no special ERP code?
// ONE headless Chromium (no GPU flags, never headed), ONE browser context (= shared IndexedDB + OPFS, as a real user's browser), ONE origin for both pages.
//   P0 viewer page: load Duplex, real push of the IfcDoor class to a Project Order (OPFS store, pk >= 990000)      [pushed project = the join target of step 4]
//   P1 ERP page:    More -> Requests -> Create New Request from that project (type Site Task, a product); then an ERP-side edit of the same Request (the ERP's own op form, for the comparison). ERP page CLOSED.
//   P2 viewer page: (ERP closed) boot the funnel sandbox, READ the Request, MOVE New -> Prepared (requestChanged rules as ops), then a report apply (Result -> Update row), verify the chain
//   P3 ERP page:    a NEW page, window 232 on that Request: status, History tab, Updates tab
// Run: node spike/request_home/spike_request_home.js > spike/request_home/spike_request_home.log
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..');
const OUT = process.env.SPIKE_OUT || path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  fs.readFile(path.join(ROOT, p), (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(buf); });
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const say = s => console.log(s);
const BLD = 'Duplex_extracted', CLS = 'IfcDoor';
const MISSING = [];
const checks = [];
const check = (name, ok, why) => { checks.push([name, ok]); say('§SPIKE_CHECK ' + name + ' ' + (ok ? 'PASS' : 'FAIL') + (why ? ' - ' + why : '')); };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const logs = {};
  const track = (page, tag) => { logs[tag] = []; page.on('console', m => logs[tag].push(m.text())); page.on('pageerror', e => logs[tag].push('PAGEERR ' + String(e.message).slice(0, 300))); page.on('dialog', d => d.dismiss().catch(() => {})); return logs[tag]; };

  // ═════════ P0 viewer page + real push ═════════
  const V = await ctx.newPage(); const VL = track(V, 'viewer');
  await V.goto(base + '/viewer/viewer.html?db=buildings/' + BLD + '.db', { waitUntil: 'domcontentloaded' });
  let ready = false;
  for (let i = 0; i < 240 && !ready; i++) { await V.waitForTimeout(1000); ready = await V.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length && APP.streaming === false && window.ProjFold && APP._SQL && window.ProjOrderState && APP.lazy)).catch(() => false); }
  say('§SPIKE_P0 viewer ready=' + ready);
  if (!ready) { say('§SPIKE_ABORT viewer never ready ' + VL.filter(l => /PAGEERR/.test(l)).slice(0, 3).join(' | ')); await browser.close(); server.close(); process.exit(2); }
  const waitLine = async (arr, re, ms, from) => { for (let i = 0; i < (ms || 20000) / 200; i++) { const l = arr.slice(from || 0).find(t => re.test(t)); if (l) return l; await sleep(200); } return null; };
  const n0 = VL.length;
  await V.evaluate(async (cls) => { await window.APP.loadNavigate(); window.APP.applyFindScope(cls, {}); }, CLS); await sleep(2500);
  await V.waitForFunction(() => { const b = document.getElementById('find-erp-btn'); return b && b.offsetWidth > 0; }, null, { timeout: 30000 }).catch(() => {});
  await V.evaluate(() => document.getElementById('find-erp-btn').click());
  const pushL = await waitLine(VL, /§PROJ_PUSH_PERSIST|§PROJ_PUSH_ERR|§PROJ_PUSH_DEFER/, 90000, n0);
  const pushP = VL.slice(n0).find(t => /§PROJ_PUSH project=/.test(t)) || '';
  say('§SPIKE_P0 push line=' + (pushL || 'none').slice(0, 160));
  await sleep(1500);
  const proj = await V.evaluate(async () => {
    const st = await window.ProjOrderState.shared(APP._SQL, () => APP.cachedFetch('../erp/ad_seed.db'), 'spike'), db = st.db, q = (s, p) => { const r = db.exec(s, p || []); return r.length ? r[0].values : []; };
    const pr = q('SELECT c_project_id, c_project_uu, value, ad_client_id, ad_org_id FROM c_project WHERE value = ?', [APP.activeBuilding])[0];
    const prod = q("SELECT m_product_id, m_product_uu, value FROM m_product WHERE value = 'IfcDoor'")[0];
    return { project: pr || null, product: prod || null, src: st.src, stamp: st.stamp };
  });
  say('§SPIKE_P0 pushed project=' + JSON.stringify(proj.project) + ' product=' + JSON.stringify(proj.product) + ' store=' + proj.src);
  if (!proj.project) { say('§SPIKE_ABORT no pushed project'); await browser.close(); server.close(); process.exit(2); }
  const PID = proj.project[0];

  // ═════════ P1 ERP page: create the Request the real way ═════════
  const E1 = await ctx.newPage(); const E1L = track(E1, 'erp1');
  const openWin = async (page, wid, record) => {
    await page.goto('about:blank'); await page.goto(base + '/erp/idempiere.html?login=GardenAdmin&window=' + wid + (record != null ? '&record=' + record : ''), { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab, null, { timeout: 60000 }); await sleep(1200);
  };
  const clickAway = async page => { await sleep(40); await page.evaluate(() => document.dispatchEvent(new MouseEvent('click', { bubbles: true }))); };
  const tip = (page, sql) => page.evaluate(s => window.__crud.withModelTrx(q => q(s, [])), sql);
  const setFld = (page, col, val) => page.evaluate(([c, v]) => { const e = document.querySelector('#idmp-inline-mount select[data-col="' + c + '"], #idmp-inline-mount input[data-col="' + c + '"]'); if (!e) return false; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [col, String(val)]);
  const getFld = (page, col) => page.evaluate(c => { const e = document.querySelector('#idmp-inline-mount select[data-col="' + c + '"], #idmp-inline-mount input[data-col="' + c + '"]'); return e ? e.value : null; }, col);
  const snap = page => page.evaluate(() => window.IdmpGridTab.snapshot());
  await openWin(E1, 130, PID);
  say('§SPIKE_P1 ERP window 130 on project ' + PID + ' sees: ' + JSON.stringify((await tip(E1, 'SELECT c_project_id, c_project_uu, value FROM c_project WHERE c_project_id=' + PID))[0]) + ' / product ' + JSON.stringify((await tip(E1, "SELECT m_product_id, m_product_uu FROM m_product WHERE value='IfcDoor'"))[0]));
  await E1.click('#idmp-toolbar button[data-tb="showmore"]', { timeout: 8000 }); await sleep(250);
  await E1.click('#idmp-tb-more [data-tb-more="requests"]', { timeout: 8000 }); await sleep(450);
  await E1.click('#idmp-req-pop [data-req="new"]'); await E1.waitForSelector('.idmp-form-new #idmp-inline-mount .cfrow', { timeout: 20000 }); await sleep(900);
  const pre = { ad_table_id: await getFld(E1, 'ad_table_id'), record_id: await getFld(E1, 'record_id'), c_project_id: await getFld(E1, 'c_project_id'), r_status_id: await getFld(E1, 'r_status_id') };
  const setOk = { summary: await setFld(E1, 'summary', 'SPIKE request-home door check'), type: await setFld(E1, 'r_requesttype_id', 990001), product: await setFld(E1, 'm_product_id', proj.product[0]), status: await setFld(E1, 'r_status_id', 990001) };
  await sleep(500);
  say('§SPIKE_P1 form prefill=' + JSON.stringify(pre) + ' set=' + JSON.stringify(setOk));
  const m0 = E1L.length;
  await E1.evaluate(() => document.querySelector('#idmp-inline-mount .ic-vb[data-v="save"]').click());
  for (let i = 0; i < 60 && !E1L.slice(m0).some(l => /^§CRUD-PERSIST key=r_request .*op=CRUD_CREATE/.test(l)); i++) await sleep(250);
  await sleep(900);
  const sn = await snap(E1), RID = sn.currentKey;
  say('§SPIKE_P1 ' + (E1L.slice(m0).find(l => /^§CRUD-PERSIST key=r_request .*op=CRUD_CREATE/.test(l)) || 'NO CREATE PERSIST LINE'));
  const erpRow1 = (await tip(E1, 'SELECT * FROM r_request WHERE r_request_id=' + RID))[0] || null;
  say('§SPIKE_P1 request created in ERP: id=' + RID + ' uu=' + (erpRow1 && erpRow1.r_request_uu) + ' type=' + (erpRow1 && erpRow1.r_requesttype_id) + ' status=' + (erpRow1 && erpRow1.r_status_id) + ' project=' + (erpRow1 && erpRow1.c_project_id) + ' product=' + (erpRow1 && erpRow1.m_product_id) + ' doc=' + (erpRow1 && erpRow1.documentno));
  if (!erpRow1) { say('§SPIKE_ABORT request not created in the ERP'); await browser.close(); server.close(); process.exit(2); }
  // the ERP's OWN edit of the same Request (UI Save) -> the ERP's own CRUD_UPDATE op form, for the comparison
  // (the Save click of a reopened record needs the form view; the same op is built by CrudCore.buildOp('update') and goes through __crud.applyOp = commitCrud, the path the Save button takes)
  const u0 = E1L.length;
  await E1.evaluate(([rid]) => { const A = window.APP; window.__crud.applyOp({ key: 'r_request', table: 'r_request', verb: 'update', ownerGated: false, op_uuid: null, op_type: 'CRUD_UPDATE', id: rid, changes: { summary: { old: 'SPIKE request-home door check', new: 'SPIKE request-home door check (ERP edit)' } }, actor: A.actor }); }, [RID]);
  for (let i = 0; i < 60 && !E1L.slice(u0).some(l => /^§CRUD-PERSIST key=r_request .*op=CRUD_UPDATE/.test(l)); i++) await sleep(250);
  say('§SPIKE_P1 ' + (E1L.slice(u0).find(l => /^§CRUD-PERSIST key=r_request .*op=CRUD_UPDATE/.test(l)) || 'NO UPDATE PERSIST LINE'));
  await sleep(600);
  const erpRowBefore = (await tip(E1, 'SELECT * FROM r_request WHERE r_request_id=' + RID))[0];
  const erpProject = (await tip(E1, 'SELECT * FROM c_project WHERE c_project_id=' + PID))[0], erpProduct = (await tip(E1, 'SELECT * FROM m_product WHERE m_product_id=' + proj.product[0]))[0];
  const erpOps = await E1.evaluate(() => { const db = window.__crud.kernelDb(); const r = db.exec("SELECT id, op_type, parameters, sig, user_tag, gid, op_uuid FROM kernel_ops WHERE op_type LIKE 'CRUD_%' AND parameters LIKE '%r_request%' ORDER BY id"); return r.length ? r[0].values : []; });
  const erpSession = await E1.evaluate(() => { const db = window.__crud.kernelDb(); const r = db.exec("SELECT parameters FROM kernel_ops WHERE parameters LIKE '%ad_session%' ORDER BY id DESC LIMIT 1"); return r.length ? r[0].values[0][0] : null; });
  const erpWho = await E1.evaluate(() => ({ actor: window.APP.actor, client: window.APP.clientId, org: window.APP.orgId, role: window.APP.roleId, pub: window.ErpSigner && window.ErpSigner.pubKeyHex, jwk: window.ErpSigner && window.ErpSigner.pubKeyJwk }));
  say('§SPIKE_P1 ERP identity actor=' + erpWho.actor + ' client=' + erpWho.client + ' org=' + erpWho.org + ' role=' + erpWho.role + ' devicekey=' + (erpWho.pub || '').slice(0, 16));
  say('§SPIKE_P1 ERP-written ledger rows on r_request: ' + erpOps.length + ' ' + JSON.stringify(erpOps.map(o => ({ id: o[0], op_type: o[1], paramKeys: Object.keys(JSON.parse(o[2])).sort(), signed: !!o[3], user_tag: o[4], gid: o[5] ? 'Y' : 'N' }))));
  say('§SPIKE_P1 ERP session row (where the actor is recorded): ' + (erpSession || 'none').slice(0, 400));
  const erpEditParams = erpOps.filter(o => o[1] === 'CRUD_UPDATE').map(o => JSON.parse(o[2]))[0] || null, erpCreateParams = erpOps.filter(o => o[1] === 'CRUD_CREATE').map(o => JSON.parse(o[2]))[0] || null;
  await E1.close();   // THE ERP PAGE IS CLOSED from here until P3
  say('§SPIKE_P1 ERP page closed');

  // ═════════ P2 viewer page, ERP closed ═════════
  const booted = await V.evaluate(async ({ base0 }) => {
    const sc = document.createElement('script'); sc.src = base0 + '/spike/request_home/ledger_home.js'; document.head.appendChild(sc); await new Promise((r, j) => { sc.onload = r; sc.onerror = () => j(new Error('ledger_home.js')); });
    const st = await window.ProjOrderState.shared(APP._SQL, () => APP.cachedFetch('../erp/ad_seed.db'), 'spike');
    if (window.AdSiteTaskOverlay && window.AdSiteTaskOverlay.ensure) window.AdSiteTaskOverlay.ensure(st.db); else {
      await new Promise((res, rej) => { const s2 = document.createElement('script'); s2.src = '../erp/ad_site_task_overlay.js'; s2.onload = res; s2.onerror = rej; document.head.appendChild(s2); }); window.AdSiteTaskOverlay.ensure(st.db); }
    // ACTOR: the viewer has no ERP login. Spike rule (extract, never invent): the AD_User of the device's most recent ERP session row in the ledger (ad_session CRUD_CREATE)
    const idb = await new Promise(r => { const q = indexedDB.open('glassbowl_kernel_ops', 2); q.onsuccess = () => r(q.result); q.onerror = () => r(null); });
    const rows = await new Promise(r => { const out = [], c = idb.transaction('ops', 'readonly').objectStore('ops').openCursor(); c.onsuccess = e => { const cur = e.target.result; if (cur) { out.push(cur.value); cur.continue(); } else r(out); }; });
    idb.close();
    let actor = null, clientId = null, orgId = null, from = 'none';
    rows.slice().reverse().some(r => { try { const p = JSON.parse(r.parameters); if (r.op_type === 'CRUD_CREATE' && p.table === 'ad_session' && p.stdDefaults && p.stdDefaults.actor != null) { actor = p.stdDefaults.actor; clientId = p.stdDefaults.clientId; orgId = p.stdDefaults.orgId; from = 'ledger ad_session op id=' + r.id; return true; } } catch (e) { /* skip */ } return false; });
    window.__spikeBoot = await SpikeLedgerHome.boot({ SQL: APP._SQL, baseDb: st.db, actor, clientId, orgId, root: base0 + '/erp/' });
    return { actor, clientId, orgId, from, ledgerRows: rows.length, kernelShared: SpikeLedgerHome.state.K === window.KernelOps };
  }, { base0: base });
  say('§SPIKE_P2 viewer booted (ERP page closed): actor=' + booted.actor + ' (from ' + booted.from + ') client=' + booted.clientId + ' org=' + booted.orgId + ' ledgerRows=' + booted.ledgerRows + ' sandboxKernelIsViewersKernel=' + booted.kernelShared);
  // (a) READ
  const rd = await V.evaluate(async ({ RID }) => {
    const H = window.SpikeLedgerHome, r = await H.read('r_request'), row = r.rows.filter(x => String(x.r_request_id) === String(RID))[0] || null;
    const q = (s, p) => { const x = H.state.base.exec(s, p || []); return x.length ? x[0].values : []; };
    const type = row ? q('SELECT name FROM r_requesttype WHERE r_requesttype_id=?', [row.r_requesttype_id])[0] : null, st = row ? q('SELECT name FROM r_status WHERE r_status_id=?', [row.r_status_id])[0] : null;
    return { row, type: type && type[0], status: st && st[0], created: r.created, chain: r.side.verify, nOps: r.side.rows.length, requests: r.rows.length };
  }, { RID });
  say('§SPIKE_READ request=' + RID + ' found=' + !!rd.row + ' type="' + rd.type + '" status="' + rd.status + '" (r_status_id=' + (rd.row && rd.row.r_status_id) + ') project=' + (rd.row && rd.row.c_project_id) + ' product=' + (rd.row && rd.row.m_product_id) + ' uu=' + (rd.row && rd.row.r_request_uu) + ' ledgerOps=' + rd.nOps + ' chain=' + JSON.stringify(rd.chain).slice(0, 80) + ' createdPks=' + JSON.stringify(rd.created));
  const colsEq = []; if (rd.row) Object.keys(erpRowBefore).forEach(c => { const a = erpRowBefore[c], b = rd.row[c]; if (String(a == null ? '' : a) !== String(b == null ? '' : b)) colsEq.push(c + ': erp=' + a + ' viewer=' + b); });
  check('READ-equals-ERP', !!rd.row && colsEq.length === 0 && rd.type === 'Site Task' && rd.status === 'New', rd.row ? ('columns compared=' + Object.keys(erpRowBefore).length + ' differing=' + JSON.stringify(colsEq)) : 'request not found by the viewer');
  // join (step 4)
  const join = await V.evaluate(async ({ RID }) => {
    const H = window.SpikeLedgerHome, r = await H.read('r_request'), row = r.rows.filter(x => String(x.r_request_id) === String(RID))[0];
    const b = H.state.base, one = (s, p) => { const x = b.exec(s, p || []); return x.length ? Object.fromEntries(x[0].columns.map((c, i) => [c.toLowerCase(), x[0].values[0][i]])) : null; };
    return { request: { id: row.r_request_id, uu: row.r_request_uu, doc: row.documentno, summary: row.summary }, project: one('SELECT c_project_id, c_project_uu, value, plannedamt FROM c_project WHERE c_project_id=?', [row.c_project_id]),
      product: one('SELECT m_product_id, m_product_uu, value, name FROM m_product WHERE m_product_id=?', [row.m_product_id]),
      line: one('SELECT c_projectline_id, plannedqty FROM c_projectline WHERE c_project_id=? AND m_product_id=?', [row.c_project_id, row.m_product_id]) };
  }, { RID });
  say('§SPIKE_JOIN request(ledger)=' + JSON.stringify(join.request) + ' -> project(viewer store)=' + JSON.stringify(join.project) + ' -> product=' + JSON.stringify(join.product) + ' -> projectline=' + JSON.stringify(join.line));
  check('JOIN-ids-and-UU-equal-ERP', !!join.project && !!join.product && join.project.c_project_uu === erpProject.c_project_uu && join.product.m_product_uu === erpProduct.m_product_uu && Number(join.project.c_project_id) === Number(erpProject.c_project_id) && Number(join.product.m_product_id) === Number(erpProduct.m_product_id), 'project id/uu ' + (join.project && join.project.c_project_id) + '/' + (join.project && join.project.c_project_uu) + ' vs ERP ' + erpProject.c_project_id + '/' + erpProject.c_project_uu + '; product ' + (join.product && join.product.m_product_id) + '/' + (join.product && join.product.m_product_uu) + ' vs ERP ' + erpProduct.m_product_id + '/' + erpProduct.m_product_uu);

  const red1 = await V.evaluate(async ({ RID, UU }) => {
    const b = SpikeLedgerHome.state.base, n = b.exec("SELECT COUNT(*) FROM r_request WHERE r_request_uu='" + UU + "'")[0].values[0][0];
    const m = SpikeLedgerHome.state.fw.RequestChanged.requestChanged(b, RID, { r_status_id: 990002 });   // the viewer's CURRENT write path (plain db.run on its own store), on the same Request
    return { inStore: n, plain: m };
  }, { RID, UU: erpRowBefore.r_request_uu });
  say('§SPIKE_RED1 today\'s path: the ERP-made Request in the viewer\'s own store rows=' + red1.inStore + '; requestChanged on that store -> ' + JSON.stringify(red1.plain) + ' (the viewer cannot see or move it without the ledger)');
  check('RED1-store-path-cannot-see-ERP-request', red1.inStore === 0 && red1.plain.ok === false, 'rows=' + red1.inStore);
  // (b) WRITE: New -> Prepared
  async function viewerCommit(label, changes, o) {
    return V.evaluate(async ({ RID, changes, o }) => {
      const H = window.SpikeLedgerHome, S = H.state; S.lockLog.length = 0;
      const d = await H.requestChangedOps(RID, changes, o);
      if (!d.ok) return { err: d.error };
      const t0 = performance.now(), before = (await H.freshSide()).rows.length, t1 = performance.now(), res = await H.commit(d.ops), t2 = performance.now(), side = await H.freshSide();
      const mine = side.rows.slice(before);
      return { ops: d.ops, derived: { changed: d.changed, nulls: d.null_columns }, res, newRows: mine.map(r => ({ id: r.id, op_type: r.op_type, parameters: r.parameters, sig: !!r.sig, sigLen: r.sig ? r.sig.length : 0, gid: r.gid, user_tag: r.user_tag, op_uuid: r.op_uuid, prev_hash: r.prev_hash, op_hash: r.op_hash })), verify: side.verify, locks: S.lockLog.slice(), total: side.rows.length, ms: { hydrate: Math.round(t1 - t0), commit: Math.round(t2 - t1) } };
    }, { RID, changes, o });
  }
  const c1 = await viewerCommit('prepare', { r_status_id: 990002 });
  if (c1.err) { say('§SPIKE_ABORT commit1 ' + c1.err); await browser.close(); server.close(); process.exit(2); }
  const lockHeld = c1.locks.some(l => l.name === 'erp-sidecar-commit' && l.held);
  say('§SPIKE_COMMIT step=prepare(New->Prepared) ops=' + c1.newRows.length + ' signed=' + c1.newRows.every(r => r.sig) + ' chain_ok=' + !!(c1.verify && c1.verify.ok) + ' lock=' + (lockHeld ? 'held' : 'none') + ' gid=' + (c1.res && c1.res.gid) + ' committed=' + !!(c1.res && c1.res.committed) + ' verifyOk=' + !!(c1.res && c1.res.verifyOk) + ' ledgerOps=' + c1.total + ' ms=' + JSON.stringify(c1.ms) + ' derived=' + JSON.stringify(c1.derived) + ' locks=' + JSON.stringify(c1.locks));
  say('§SPIKE_COMMIT ops: ' + c1.newRows.map(r => r.op_type + ' ' + (JSON.parse(r.parameters).table) + ' paramKeys=' + JSON.stringify(Object.keys(JSON.parse(r.parameters)).sort())).join(' | '));
  { const Eb = await ctx.newPage(); track(Eb, 'erp1b'); await openWin(Eb, 232, null);
    const m1 = await tip(Eb, 'SELECT s.name AS status, r.r_status_id FROM r_request r JOIN r_status s ON s.r_status_id=r.r_status_id WHERE r.r_request_id=' + RID), h1 = await tip(Eb, 'SELECT r_requestaction_id, r_status_id, nullcolumns FROM r_requestaction WHERE r_request_id=' + RID), u1 = await tip(Eb, 'SELECT r_requestupdate_id FROM r_requestupdate WHERE r_request_id=' + RID);
    say('§SPIKE_ERP_SEES step=after-prepare (a NEW ERP page, viewer committed while no ERP page was open) status=' + (m1[0] && m1[0].status) + ' history_rows=' + h1.length + ' history_holds=' + JSON.stringify(h1.map(h => h.r_status_id)) + ' update_rows=' + u1.length);
    check('ERP-SEES-after-prepare', m1[0] && m1[0].status === 'Prepared' && h1.length === 1 && Number(h1[0].r_status_id) === 990001 && u1.length === 0, 'status=' + (m1[0] && m1[0].status) + ' history=' + h1.length);
    await Eb.close(); }
  const c2 = await viewerCommit('report', { result: 'Door checked, hinge tightened. [x] latch ok', r_status_id: 990004 }, { update_uu: require('crypto').randomUUID() });
  if (c2.err) { say('§SPIKE_ABORT commit2 ' + c2.err); await browser.close(); server.close(); process.exit(2); }
  say('§SPIKE_COMMIT step=report-apply(Prepared->Reported + Result) ops=' + c2.newRows.length + ' signed=' + c2.newRows.every(r => r.sig) + ' chain_ok=' + !!(c2.verify && c2.verify.ok) + ' lock=' + (c2.locks.some(l => l.name === 'erp-sidecar-commit' && l.held) ? 'held' : 'none') + ' committed=' + !!(c2.res && c2.res.committed) + ' ledgerOps=' + c2.total + ' derived=' + JSON.stringify(c2.derived));
  check('COMMIT-signed-chain-lock', c1.newRows.length === 2 && c1.newRows.every(r => r.sig) && c1.verify.ok && lockHeld && c2.newRows.length === 3 && c2.newRows.every(r => r.sig) && c2.verify.ok, 'c1 ops=' + c1.newRows.length + ' c2 ops=' + c2.newRows.length);
  // form comparison: viewer-written vs ERP-written
  const vUpd = JSON.parse(c1.newRows.filter(r => r.op_type === 'CRUD_UPDATE')[0].parameters), vCre = JSON.parse(c1.newRows.filter(r => r.op_type === 'CRUD_CREATE')[0].parameters);
  const meta = p => ({ _sv: p._sv, _sigv: p._sigv, signed_by: p.signed_by ? p.signed_by.slice(0, 12) : null });
  say('§SPIKE_FORM ERP update  paramKeys=' + JSON.stringify(Object.keys(erpEditParams || {}).sort()) + ' meta=' + JSON.stringify(meta(erpEditParams || {})) + ' actor=' + (erpEditParams && erpEditParams.actor));
  say('§SPIKE_FORM VIEW update paramKeys=' + JSON.stringify(Object.keys(vUpd).sort()) + ' meta=' + JSON.stringify(meta(vUpd)) + ' actor=' + vUpd.actor);
  say('§SPIKE_FORM ERP create  paramKeys=' + JSON.stringify(Object.keys(erpCreateParams || {}).sort()) + ' meta=' + JSON.stringify(meta(erpCreateParams || {})) + ' stdDefaults=' + JSON.stringify(erpCreateParams && erpCreateParams.stdDefaults));
  say('§SPIKE_FORM VIEW create paramKeys=' + JSON.stringify(Object.keys(vCre).sort()) + ' meta=' + JSON.stringify(meta(vCre)) + ' stdDefaults=' + JSON.stringify(vCre.stdDefaults) + ' fields=' + JSON.stringify(vCre.fields));
  const sameSigner = vUpd.signed_by && erpEditParams && vUpd.signed_by === erpEditParams.signed_by && vUpd.signed_by === erpWho.pub;
  check('FORM-same-signer-and-stamps', !!sameSigner && vUpd._sigv === 2 && (erpEditParams || {})._sigv === 2 && vUpd._sv === (erpEditParams || {})._sv, 'signed_by equal=' + sameSigner + ' _sigv v/e=' + vUpd._sigv + '/' + (erpEditParams || {})._sigv + ' _sv v/e=' + vUpd._sv + '/' + (erpEditParams || {})._sv);
  // ledger verifier: dump the ledger as JSONL, run the door's page-verifier over it (common/door/ledger_sign.js verify = KernelOps.verifyChain with the device public key)
  const dump = await V.evaluate(() => SpikeLedgerHome.dumpRows());
  const jsonl = path.join(OUT, 'ledger_after_viewer.jsonl'), jwkf = path.join(OUT, 'device_pub.jwk');
  fs.writeFileSync(jsonl, dump.map(r => JSON.stringify(r)).join('\n') + '\n'); fs.writeFileSync(jwkf, JSON.stringify(erpWho.jwk));
  const vr = cp.spawnSync('node', [path.join(ROOT, 'common', 'door', 'ledger_sign.js'), 'verify', jsonl, jwkf], { env: Object.assign({}, process.env, { RED1_DOOR_KEY: path.join(OUT, 'door_key.json'), RED1_LEDGER_ROSTER: path.join(OUT, 'roster.json') }), encoding: 'utf8' });
  const ver = (vr.stdout || '') + (vr.stderr || '') + ' exit=' + vr.status;
  say('§SPIKE_LEDGER_VERIFY door verifier (common/door/ledger_sign.js verify, KernelOps.verifyChain + device pubkey) rows=' + dump.length + ' out=' + JSON.stringify(String(ver).trim().slice(0, 200)));
  say('§SPIKE_LEDGER_VERIFY ok=' + /verify OK/.test(ver));
  { const lines = fs.readFileSync(jsonl, 'utf8').split('\n').filter(Boolean).map(JSON.parse), k = lines.length - 2; lines[k].parameters = lines[k].parameters.replace(/"changes":\{/, '"changes":{"x_tamper":{"old":1,"new":2},'); if (lines[k].parameters === dump[k].parameters) lines[k].parameters = lines[k].parameters + ' ';
    const tf = path.join(OUT, 'ledger_tampered.jsonl'); fs.writeFileSync(tf, lines.map(r => JSON.stringify(r)).join('\n') + '\n');
    const tr = cp.spawnSync('node', [path.join(ROOT, 'common', 'door', 'ledger_sign.js'), 'verify', tf, jwkf], { env: Object.assign({}, process.env, { RED1_DOOR_KEY: path.join(OUT, 'door_key.json'), RED1_LEDGER_ROSTER: path.join(OUT, 'roster.json') }), encoding: 'utf8' });
    say('§SPIKE_RED2 tampered row ' + lines[k].id + ' (' + lines[k].op_type + '): verifier says ' + JSON.stringify(((tr.stdout || '') + (tr.stderr || '')).trim().slice(0, 160)));
    check('RED2-verifier-detects-tamper', /verify FAIL/.test((tr.stdout || '') + (tr.stderr || '')), 'the verifier must be able to say NO'); }
  check('LEDGER-VERIFY', /verify OK/.test(ver), String(ver).trim().slice(0, 120));

  // ═════════ P3 a NEW ERP page ═════════
  const E2 = await ctx.newPage(); const E2L = track(E2, 'erp2');
  await openWin(E2, 232, null);
  const hyd = E2L.filter(l => /§OPLOG-HYDRATE/.test(l)); say('§SPIKE_P3 ERP boot hydrate lines: ' + hyd.join(' || '));
  say('§SPIKE_P3 window opened: current=' + (await snap(E2)).currentKey + ' rows=' + JSON.stringify((await snap(E2)).rows.map(r => r.pk)));
  await E2.evaluate(() => { const b = Array.from(document.querySelectorAll('#idmp-toolbar button')).find(x => x.textContent.trim() === '\u25B6\u25B6'); b.click(); }); await sleep(1200);   // Last record
  const grid = await E2.evaluate(() => { const t = document.querySelector('#idmp-toolbar button[data-tb="toggle"]'); if (t) t.click(); return new Promise(r => setTimeout(() => { const tr = document.querySelector('tr[data-ad-record="-2"]'); if (!tr) { r(null); return; } const cell = c => { const td = tr.querySelector('td[data-ad-col="' + c + '"]'); return td ? td.textContent : null; }; r({ status: cell('R_Status_ID'), summary: cell('Summary'), documentno: cell('DocumentNo') }); }, 900)); });
  say('§SPIKE_P3 ERP Request window GRID row -2 as the user sees it: ' + JSON.stringify(grid));
  await E2.evaluate(() => { const t = document.querySelector('#idmp-toolbar button[data-tb="toggle"]'); if (t) t.click(); }); await sleep(900);
  const s0 = await snap(E2);
  const reqTab = { currentKey: s0.currentKey, tab: s0.tab, rows: s0.rows.length };
  const fldStatus = await E2.evaluate(() => { const e = document.querySelector('#idmp-inline-mount select[data-col="r_status_id"]'); return e ? { value: e.value, label: e.selectedOptions[0] && e.selectedOptions[0].textContent } : null; });
  const tabs = await E2.$$eval('#idmp-tabstrip .idmp-adtab', e => e.map(x => x.textContent.trim()));
  const clickTab = async i => { await E2.evaluate(k => { const t = document.querySelectorAll('#idmp-tabstrip .idmp-adtab')[k]; t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); t.click(); }, i); await sleep(1200); };
  await clickTab(1); const sU = await snap(E2); await clickTab(2); const sH = await snap(E2);
  const model = await tip(E2, 'SELECT s.name AS status, r.r_status_id, r.lastresult, r.datelastaction, r.result FROM r_request r JOIN r_status s ON s.r_status_id=r.r_status_id WHERE r.r_request_id=' + RID);
  const hist = await tip(E2, 'SELECT r_requestaction_id, r_status_id, nullcolumns, createdby, created FROM r_requestaction WHERE r_request_id=' + RID + ' ORDER BY r_requestaction_id DESC');
  const upd = await tip(E2, 'SELECT r_requestupdate_id, result, createdby FROM r_requestupdate WHERE r_request_id=' + RID + ' ORDER BY r_requestupdate_id DESC');
  say('§SPIKE_P3 ERP window 232 tabs=' + JSON.stringify(tabs) + ' requestTab current=' + reqTab.currentKey + ' statusField=' + JSON.stringify(fldStatus));
  say('§SPIKE_P3 ERP model: ' + JSON.stringify(model) + ' history=' + JSON.stringify(hist) + ' updates=' + JSON.stringify(upd));
  say('§SPIKE_ERP_SEES status=' + (model[0] && model[0].status) + ' (r_status_id=' + (model[0] && model[0].r_status_id) + ') history_rows=' + hist.length + ' update_rows=' + upd.length + ' | grid: Updates tab rows=' + sU.rows.length + ' (link=' + sU.linkColumn + '=' + sU.linkValue + ') History tab rows=' + sH.rows.length + ' (link=' + sH.linkColumn + '=' + sH.linkValue + ') | history previous status ids (chronological)=' + JSON.stringify(hist.slice().sort((a, b) => Math.abs(a.r_requestaction_id) - Math.abs(b.r_requestaction_id)).map(h => h.r_status_id)));
  check('ERP-SEES-status-history-updates', model[0] && model[0].status === 'Reported' && hist.length === 2 && hist.slice().sort((a, b) => Math.abs(a.r_requestaction_id) - Math.abs(b.r_requestaction_id)).map(h => Number(h.r_status_id)).join() === '990001,990002' && upd.length === 1 && sU.rows.length === 1 && sH.rows.length === 2 && grid && grid.status === 'Reported' && String(reqTab.currentKey) === String(RID), 'status=' + (model[0] && model[0].status) + ' history=' + hist.length + ' updates=' + upd.length + ' gridU=' + sU.rows.length + ' gridH=' + sH.rows.length);
  // the ERP's own verifier on its own hydrate of the log the viewer wrote to
  const erpVerify = await E2.evaluate(async () => { const v = await window.KernelOps.verifyChain(window.__crud.kernelDb()); return v; });
  say('§SPIKE_ERP_VERIFY KernelOps.verifyChain on the ERP page\'s own hydrated sidecar (device signer installed) = ' + JSON.stringify(erpVerify).slice(0, 120));
  check('ERP-OWN-VERIFY', !!erpVerify.ok, JSON.stringify(erpVerify).slice(0, 100));

  fs.writeFileSync(path.join(OUT, 'viewer_console.log'), logs.viewer.join('\n')); fs.writeFileSync(path.join(OUT, 'erp1_console.log'), logs.erp1.join('\n')); fs.writeFileSync(path.join(OUT, 'erp2_console.log'), logs.erp2.join('\n'));
  const errs = [].concat(logs.viewer, logs.erp1, logs.erp2).filter(l => /PAGEERR/.test(l)); say('§SPIKE_PAGEERRORS n=' + errs.length + ' ' + JSON.stringify(errs.slice(0, 5)));
  const fails = checks.filter(c => !c[1]).length;
  say('§SPIKE_VERDICT checks=' + checks.length + ' fail=' + fails + ' => ' + (fails ? 'NO (see failing check)' : 'YES'));
  await browser.close(); server.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('§SPIKE_CRASH ' + (e && e.stack || e)); process.exit(3); });
