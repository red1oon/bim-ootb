// ⚠ DO NOT REMOVE — W-REQUEST-ONE-HOME (bim-compiler prompts/MOBILE_PERF.md WO-36: Requests have ONE home, the ERP's signed ledger). READ THE LOG after every run (§W-REQUEST-ONE-HOME lines; the exit code is not evidence).
// Real viewer page + real ERP pages on ONE origin and ONE browser context (= one shared IndexedDB, as a real person's browser), headless Chromium, SOFTWARE rendering, never headed. Duplex.
// THE ISSUE: a Request created in the ERP window was never seen by the viewer's "Prepare site mission", and nothing the viewer wrote showed in the ERP's Request window (two stores).
//   H1 SEEN        the Request is created ON THE ERP PAGE the real way (More > Requests > New, after a real Find "> ERP" push); with the ERP page CLOSED, "Prepare site mission" in the viewer sees it: §MISSION_PREPARE requests=1 prepared=1
//   H2 ERP-SEES    a freshly opened ERP page shows status Prepared and ONE History row holding New (the Request window's own tabs)
//   H3 LOOP        a status edit made IN the ERP window (to On site) is seen by the viewer's next action (the pickup finds it already On site: moved=0 already=1) and has its own History row (H4); then the done report and Verify:
//                  after each step a fresh ERP page shows the status, the Update row (text, ticks, the site person named), and the History trail New > Prepared > On site > Reported > Verified
//   H5 NO-LOGIN    a browser with NO ERP login on record: Prepare is refused with the sign-in line, the ledger length is unchanged; a login whose role lacks the Request window: refused, ledger unchanged
//   H6 LEDGER      the ledger verifies end to end and CreatedBy/UpdatedBy of the viewer's ops equal the signed-in ERP user
//   H7 NO-STORE    nothing Request-related is written to the viewer's store: the row counts of r_request / r_requestaction / r_requestupdate in the viewer's Project-Order store are unchanged through the whole loop
//   RED R1 the viewer reading r_request from its own store again -> H1 FAILS ; R2 the login check removed -> H5 FAILS ; (R3 the lock removed -> erp/tests/witness_ledger_core.js L5)
// NOT DONE HERE (named): the phone leg (Send to site, phone opens the file, done report built on the phone, Get from team) - viewer/tests/witness_mission_delivery.js owns it; this witness applies the report with the
//   SAME functions "Get from team" calls (APP.applyMissionPickup / APP.applyMissionReport) and verifies with APP.verifyRequest.
// Run: node viewer/tests/witness_request_one_home.js > viewer/tests/witness_request_one_home.log   (about 6 minutes)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), BLD = 'Duplex_extracted', CLS = 'IfcDoor';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.sql': 'text/plain', '.bin': 'application/octet-stream' };
let MUT = null;   // red control: { file:'/viewer/x.js', edits:[{from,to}] }
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; } let body = buf; if (MUT && p === MUT.file) { let t = buf.toString('utf8'); MUT.edits.forEach(m => { if (t.indexOf(m.from) < 0) throw new Error('red control: snippet not found ' + m.from); t = t.replace(m.from, m.to); }); body = Buffer.from(t); } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }); });
const sleep = ms => new Promise(r => setTimeout(r, ms)), S = m => console.log(m);
const checks = [], reds = [];
const check = (n, ok, why) => { checks.push([n, !!ok]); S('§W-REQUEST-ONE-HOME-CHECK ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + (why ? ' - ' + why : '')); return !!ok; };
const LAUNCH = { args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--disable-gpu-compositing'] };

async function viewerPage(ctx, base) {
  const page = await ctx.newPage(), cons = []; page.on('console', m => cons.push(m.text())); page.on('pageerror', e => cons.push('PAGEERR ' + e.message)); page.on('dialog', d => d.dismiss().catch(() => {}));
  await page.goto(base + '/viewer/viewer.html?db=buildings/' + BLD + '.db', { waitUntil: 'domcontentloaded' });
  let ready = false; for (let i = 0; i < 240 && !ready; i++) { await page.waitForTimeout(1000); ready = await page.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length && APP.streaming === false && window.ProjFold && APP._SQL && window.ProjOrderState && APP.lazy)).catch(() => false); }
  return { page, cons, ready };
}
const waitLine = async (arr, re, ms, from) => { for (let i = 0; i < (ms || 20000) / 200; i++) { const l = arr.slice(from || 0).find(t => re.test(t)); if (l) return l; await sleep(200); } return null; };
async function erpPage(ctx, base, wid, login) {
  const page = await ctx.newPage(), cons = []; page.on('console', m => cons.push(m.text())); page.on('pageerror', e => cons.push('PAGEERR ' + e.message)); page.on('dialog', d => d.dismiss().catch(() => {}));
  await page.goto(base + '/erp/idempiere.html?login=' + (login || 'GardenAdmin') + '&window=' + wid, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 90000 }); await sleep(1200);
  return { page, cons };
}
const tip = (page, sql) => page.evaluate(s => window.__crud.withModelTrx(q => q(s, [])), sql);
const ledgerRows = page => page.evaluate(async () => { const idb = await new Promise(r => { const q = indexedDB.open('glassbowl_kernel_ops', 2); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); if (!idb) return []; const rows = await window.KernelOps.readAllOpsRecords(idb, 'ops'); idb.close(); return rows; });
const setFld = (page, col, val) => page.evaluate(([c, v]) => { const e = document.querySelector('#idmp-inline-mount select[data-col="' + c + '"], #idmp-inline-mount input[data-col="' + c + '"]'); if (!e) return false; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [col, String(val)]);

// what a fresh ERP page shows of one Request: status name, History trail (previous status names, oldest first), Update rows
async function erpView(ctx, base, rid) {
  const E = await erpPage(ctx, base, 232);
  const v = await E.page.evaluate(id => window.__crud.withModelTrx(q => {
    const r = q('SELECT s.name AS status, r.summary FROM r_request r JOIN r_status s ON s.r_status_id=r.r_status_id WHERE r.r_request_id=?', [id])[0] || null;
    const hist = q('SELECT a.r_requestaction_id AS id, a.r_status_id AS st, (SELECT name FROM r_status WHERE r_status_id=a.r_status_id) AS name FROM r_requestaction a WHERE a.r_request_id=?', [id]).sort((a, b) => Math.abs(a.id) - Math.abs(b.id));
    const upd = q('SELECT result, createdby FROM r_requestupdate WHERE r_request_id=? ORDER BY ABS(r_requestupdate_id)', [id]);
    return { r, hist: hist.map(h => h.name), upd };
  }), rid);
  await E.page.close(); return v;
}

async function runLoop(label, o) {
  o = o || {};
  const browser = await chromium.launch(LAUNCH), ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const A = await serve();
  const V = await viewerPage(ctx, A.base); S('§RQH ' + label + ' viewer ready=' + V.ready); if (!V.ready) { await browser.close(); A.s.close(); return { dead: true }; }
  // the real push of the class to a Project Order (the viewer's store; pk >= 990000 rows the ERP overlay copies identically)
  let n0 = V.cons.length;
  await V.page.evaluate(async cls => { await window.APP.loadNavigate(); window.APP.applyFindScope(cls, {}); }, CLS); await sleep(2500);
  await V.page.waitForFunction(() => { const b = document.getElementById('find-erp-btn'); return b && b.offsetWidth > 0; }, null, { timeout: 30000 }).catch(() => {});
  await V.page.evaluate(() => document.getElementById('find-erp-btn').click()); await waitLine(V.cons, /§PROJ_PUSH_PERSIST|§PROJ_PUSH_ERR|§PROJ_PUSH_DEFER/, 90000, n0); await sleep(1500);
  const proj = await V.page.evaluate(async () => { const st = await window.ProjOrderState.shared(APP._SQL, () => APP.cachedFetch('../erp/ad_seed.db'), 'rqh'), db = st.db, q = (s, p) => { const r = db.exec(s, p || []); return r.length ? r[0].values : []; };
    return { project: q('SELECT c_project_id FROM c_project WHERE value=?', [APP.activeBuilding])[0], product: q("SELECT m_product_id FROM m_product WHERE value='IfcDoor'")[0] }; });
  S('§RQH ' + label + ' pushed project=' + JSON.stringify(proj.project) + ' product=' + JSON.stringify(proj.product));
  if (!proj.project) { await browser.close(); A.s.close(); return { dead: true }; }
  const PID = proj.project[0];
  const storeCounts = () => V.page.evaluate(async () => { const st = await window.ProjOrderState.shared(APP._SQL, () => APP.cachedFetch('../erp/ad_seed.db'), 'rqh'), db = st.db, c = t => { try { return db.exec('SELECT COUNT(*) FROM ' + t)[0].values[0][0]; } catch (e) { return -1; } }; return { r_request: c('r_request'), r_requestaction: c('r_requestaction'), r_requestupdate: c('r_requestupdate') }; });
  const store0 = await storeCounts();
  // ERP page: the Request, the real way
  const E1 = await erpPage(ctx, A.base, 130); await E1.page.goto('about:blank'); await E1.page.goto(A.base + '/erp/idempiere.html?login=GardenAdmin&window=130&record=' + PID, { waitUntil: 'load' });
  await E1.page.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 90000 }); await sleep(1500);
  await E1.page.click('#idmp-toolbar button[data-tb="showmore"]', { timeout: 8000 }); await sleep(250);
  await E1.page.click('#idmp-tb-more [data-tb-more="requests"]', { timeout: 8000 }); await sleep(450);
  await E1.page.click('#idmp-req-pop [data-req="new"]'); await E1.page.waitForSelector('.idmp-form-new #idmp-inline-mount .cfrow', { timeout: 20000 }); await sleep(900);
  await setFld(E1.page, 'summary', 'RQH one home door check'); await setFld(E1.page, 'r_requesttype_id', 990001); await setFld(E1.page, 'm_product_id', proj.product[0]); await setFld(E1.page, 'r_status_id', 990001); await sleep(500);
  const m0 = E1.cons.length; await E1.page.evaluate(() => document.querySelector('#idmp-inline-mount .ic-vb[data-v="save"]').click());
  await waitLine(E1.cons, /^§CRUD-PERSIST key=r_request .*op=CRUD_CREATE/, 20000, m0); await sleep(1200);
  const RID = await E1.page.evaluate(() => window.IdmpGridTab.snapshot().currentKey);
  const row1 = (await tip(E1.page, 'SELECT r_request_uu, r_status_id FROM r_request WHERE r_request_id=' + RID))[0];
  const login = await E1.page.evaluate(() => window.__crud.deviceLogin());
  S('§RQH ' + label + ' ERP created request id=' + RID + ' uu=' + (row1 && row1.r_request_uu) + ' status=' + (row1 && row1.r_status_id) + ' device_login=' + JSON.stringify(login));
  await E1.page.close();   // the ERP page is CLOSED from here
  const out = { label, RID, UU: row1 && row1.r_request_uu, login, A, browser, ctx, V, PID, store0, storeCounts };
  if (!RID || !row1) { out.dead = true; return out; }
  // H1: Prepare in the viewer, ERP closed
  n0 = V.cons.length;
  const prep = await V.page.evaluate(async pid => { if (!window.APP.prepareMission) await APP.lazy('missionproc'); try { const r = await APP.prepareMission(pid, {}); return { prepared: r.prepared, skipped: r.skipped.length, error: r.error || null, refused_login: !!r.refused_login }; } catch (e) { return { thrown: String(e && e.message) }; } }, PID);
  const pl = V.cons.slice(n0).find(t => /^§MISSION_PREPARE project=/.test(t)) || '';
  S('§RQH ' + label + ' prepare result=' + JSON.stringify(prep) + ' line=' + pl.slice(0, 200));
  out.prep = prep; out.prepLine = pl; out.n0 = n0;
  return out;
}
function serve() { return new Promise(r => { const s = http.createServer(server.listeners('request')[0]); s.listen(0, '127.0.0.1', () => r({ s, base: 'http://127.0.0.1:' + s.address().port })); }); }

(async () => {
  // ═══ the green run ═══
  const g = await runLoop('green');
  if (g.dead) { S('§W-REQUEST-ONE-HOME verdict=INCONCLUSIVE (setup failed)'); process.exit(2); }
  const { ctx, A, V, RID, UU, PID } = g;
  check('H1-SEES-ERP-REQUEST', /requests=1 prepared=1/.test(g.prepLine), g.prepLine.slice(0, 160));
  let view = await erpView(ctx, A.base, RID);
  check('H2-ERP-SEES-PREPARED', view.r && view.r.status === 'Prepared' && view.hist.length === 1 && view.hist[0] === 'New', JSON.stringify(view.hist) + ' status=' + (view.r && view.r.status));
  // H3/H4: a status edit made IN the ERP window (to On site)
  const E2 = await erpPage(ctx, A.base, 232);
  const ids = await tip(E2.page, "SELECT s.r_status_id AS id, s.name FROM r_status s WHERE s.r_statuscategory_id=(SELECT r_statuscategory_id FROM r_status WHERE r_status_id=990001) ORDER BY s.seqno");
  const onsite = ids.find(x => x.name === 'On site');
  const ed = await E2.page.evaluate(async ([rid, to]) => { const A = window.__crud, cur = A.withModelTrx(q => q('SELECT r_status_id AS s FROM r_request WHERE r_request_id=?', [rid])[0]);
    const w = new Promise(r => { const h = ev => { removeEventListener('overlay:committed', h); r(ev.detail); }; addEventListener('overlay:committed', h); setTimeout(() => r(null), 20000); });
    A.applyOp({ key: 'r_request', table: 'r_request', verb: 'update', op_type: 'CRUD_UPDATE', id: rid, changes: { r_status_id: { old: cur.s, new: to } }, actor: window.APP.actor, ownerGated: false }); return !!(await w); }, [Number(RID), onsite && onsite.id]);
  await E2.page.close();
  S('§RQH ERP edit to On site ok=' + ed);
  const pk = await V.page.evaluate(async ([uu]) => { const r = await APP.applyMissionPickup({ mission: 'M-rqh', requests: [uu], by: 'Site person A' }); return { moved: r.moved, already: r.already, missing: r.missing, refused: r.refused }; }, [UU]);
  S('§RQH pickup ' + JSON.stringify(pk) + ' viewer-lines: ' + V.cons.filter(t => /REQLEDGER|MISSION_ONSITE|PAGEERR/.test(t)).slice(-8).join(' | '));
  view = await erpView(ctx, A.base, RID);
  check('H4-ERP-EDIT-SEEN-AND-LOGGED', ed && pk.moved === 0 && pk.already === 1 && view.r.status === 'On site' && view.hist.join('>') === 'New>Prepared', 'pickup=' + JSON.stringify(pk) + ' trail=' + view.hist.join('>'));
  const rep = { kind: 'task-report', mission: 'M-rqh', task: UU, outcome: 'done', at: new Date().toISOString(), by: 'Site person A', answers: { result: 'Door checked, latch ok' }, checklist: [{ text: 'hinges tight', done: true }, { text: 'latch ok', done: false }] };
  const ap = await V.page.evaluate(async ([rep]) => { const r = await APP.applyMissionReport(rep, { kid: 'abcd1234abcd1234' }); return { status: r.status, refused: r.refused, update_id: r.update_id }; }, [rep]);
  view = await erpView(ctx, A.base, RID);
  const u = view.upd[0] && String(view.upd[0].result);
  check('H3-REPORT-SEEN-BY-ERP', ap.status === 'Reported' && view.r.status === 'Reported' && view.upd.length === 1 && /Door checked, latch ok/.test(u) && /\[x\] hinges tight/.test(u) && /\[ \] latch ok/.test(u) && /Reported by Site person A/.test(u) && view.hist.join('>') === 'New>Prepared>On site', 'status=' + view.r.status + ' updates=' + view.upd.length + ' trail=' + view.hist.join('>') + ' result=' + JSON.stringify(u));
  const vf = await V.page.evaluate(async uu => { const r = await APP.verifyRequest(uu); return r; }, UU);
  view = await erpView(ctx, A.base, RID);
  check('H3-VERIFY-SEEN-BY-ERP', vf.ok && view.r.status === 'Verified' && view.hist.join('>') === 'New>Prepared>On site>Reported', 'verify=' + JSON.stringify(vf) + ' status=' + view.r.status + ' trail=' + view.hist.join('>'));
  const sp = await V.page.evaluate(async () => { try { const f = await APP.siteProgressCompute ? null : null; return null; } catch (e) { return null; } });
  // H6: the ledger, end to end, and who the viewer's ops are recorded under
  const E3 = await erpPage(ctx, A.base, 232);
  const rows = await ledgerRows(E3.page), ver = await E3.page.evaluate(async () => window.KernelOps.verifyChain(window.__crud.kernelDb()));
  const reqOps = rows.map(r => { try { return Object.assign({ id: r.id, op_type: r.op_type }, JSON.parse(r.parameters)); } catch (e) { return null; } }).filter(p => p && /^r_request(action|update)?$/.test(p.table || '') && p.op_type !== 'CRUD_CREATE' || p && p.op_type === 'CRUD_CREATE' && /^r_request(action|update)$/.test(p.table || ''));
  const actors = reqOps.map(p => p.op_type === 'CRUD_CREATE' ? (p.stdDefaults && p.stdDefaults.actor) : p.actor).filter(a => a != null);
  const who = g.login && g.login.actor;
  check('H6-LEDGER-VERIFIES-AND-WHO', ver.ok && actors.length >= 6 && actors.every(a => String(a) === String(who)), 'verify=' + JSON.stringify(ver) + ' viewer/ERP request ops=' + reqOps.length + ' actors=' + JSON.stringify([...new Set(actors)]) + ' signed-in=' + who);
  // H7
  const store1 = await g.storeCounts();
  check('H7-NO-REQUEST-WRITE-TO-VIEWER-STORE', JSON.stringify(store1) === JSON.stringify(g.store0), 'before ' + JSON.stringify(g.store0) + ' after ' + JSON.stringify(store1));
  // H5a: a login whose role lacks the Request window (a newer open ad_session row, written the way the ERP page writes it)
  const lenBefore = rows.length;
  const roleNo = await tip(E3.page, "SELECT r.ad_role_id AS id FROM ad_role r WHERE r.isactive='Y' AND NOT EXISTS (SELECT 1 FROM ad_window_access w WHERE w.ad_role_id=r.ad_role_id AND w.ad_window_id=232 AND w.isactive='Y') ORDER BY r.ad_role_id LIMIT 1");
  await E3.page.evaluate(async role => { await new Promise(r => window.__crud.applyOpGroup([{ op_type: 'CRUD_CREATE', table: 'ad_session', id: null, fields: { websession: 'rqh-role-test', servername: 'localhost', ad_role_id: role, processed: 'N' }, cas: null, stdDefaults: { actor: window.APP.actor, clientId: window.APP.clientId, orgId: 0 } }], r)); }, roleNo[0] && roleNo[0].id);
  const len2 = (await ledgerRows(E3.page)).length; await E3.page.close();
  const r5a = await V.page.evaluate(async pid => { const r = await APP.prepareMission(pid, {}); return { error: r.error, prepared: r.prepared.length, refused_login: !!r.refused_login }; }, PID);
  // count the ops store from a blank same-origin page: opening an ERP page would itself write a login (ad_session) row and spoil the count
  const len3 = await (async () => { const P = await ctx.newPage(); await P.goto(A.base + '/erp/sw.js').catch(() => {}); const n = await P.evaluate(() => new Promise(r => { const q = indexedDB.open('glassbowl_kernel_ops', 2); q.onsuccess = () => { const idb = q.result, c = idb.transaction('ops', 'readonly').objectStore('ops').count(); c.onsuccess = () => { idb.close(); r(c.result); }; c.onerror = () => r(-1); }; q.onerror = () => r(-1); })); await P.close(); return n; })();
  check('H5-ROLE-WITHOUT-REQUEST-WINDOW-REFUSED', !!roleNo[0] && r5a.refused_login && /does not have the Request window/.test(r5a.error || '') && len3 === len2, 'role=' + (roleNo[0] && roleNo[0].id) + ' answer=' + JSON.stringify(r5a) + ' ledger ' + len2 + ' -> ' + len3);
  await g.browser.close(); A.s.close();

  // H5b: a browser with NO ERP login on record (a fresh context): refused with the sign-in line, ledger unchanged
  const nl = await runNoLogin('H5-no-login', null);
  check('H5-NO-LOGIN-REFUSED', nl.ok, nl.why);
  // RED R2: the login check removed -> H5 must FAIL
  MUT = { file: '/viewer/request_ledger.js', edits: [{ from: "if (!l) { log('§REQLEDGER_REFUSED why=no-login'); return { ok: false, why: NOLOGIN }; }", to: "if (!l) { l = { actor: 100, clientId: 11, orgId: 0, roleId: 102 }; }" }, { from: 'var l = await who();', to: 'var l = await who(); void 0;' }] };
  const r2 = await runNoLogin('R2', true); MUT = null;
  reds.push(['R2-login-check-removed-H5-FAILS', !r2.ok]); S('§W-REQUEST-ONE-HOME-RED R2-login-check-removed-H5-FAILS ' + (!r2.ok ? 'FIRED' : 'NOT-FIRED') + ' - ' + r2.why);
  // RED R1: the viewer reading r_request from its own store again -> H1 must FAIL
  MUT = { file: '/viewer/request_ledger.js', edits: [{ from: "function tipRows(sql, params) { return LC.withTipQuery(function (q) { return q(sql, params || []); }); }", to: "function tipRows(sql, params) { var x = db.exec(sql, params || []); if (!x.length) return []; return x[0].values.map(function (v) { var o = {}; x[0].columns.forEach(function (c, i) { o[c.toLowerCase()] = v[i]; }); return o; }); }" }] };
  const r1 = await runLoop('R1', { store: true }); MUT = null;
  if (!r1.dead) { const hit = /requests=1 prepared=1/.test(r1.prepLine); reds.push(['R1-viewer-reads-its-own-store-H1-FAILS', !hit]); S('§W-REQUEST-ONE-HOME-RED R1-viewer-reads-its-own-store-H1-FAILS ' + (!hit ? 'FIRED' : 'NOT-FIRED') + ' - ' + r1.prepLine.slice(0, 120)); await r1.browser.close(); r1.A.s.close(); }
  const fails = checks.filter(c => !c[1]).length, redOk = reds.filter(r => r[1]).length;
  S('§W-REQUEST-ONE-HOME checks=' + checks.length + ' fail=' + fails + ' red=' + redOk + '/2 (R3, the lock removed, is erp/tests/witness_ledger_core.js L5)' + ' verdict=' + (!checks.length ? 'INCONCLUSIVE' : fails ? 'FAIL' : (reds.length === 2 && redOk === 2 ? 'PASS' : 'FAIL(red controls ' + redOk + '/2 fired)')));
  process.exit(fails ? 1 : 0);
})().catch(e => { S('§W-REQUEST-ONE-HOME-CRASH ' + (e && e.stack || e)); process.exit(3); });

// a fresh browser context: nothing in IndexedDB, so no ERP login is on record. Prepare must be refused with the sign-in line and write nothing.
async function runNoLogin(label, expectWrite) {
  const browser = await chromium.launch(LAUNCH), ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } }), A = await serve();
  try {
    const V = await viewerPage(ctx, A.base); if (!V.ready) return { ok: false, why: 'viewer not ready' };
    const n0 = V.cons.length;
    await V.page.evaluate(async cls => { await window.APP.loadNavigate(); window.APP.applyFindScope(cls, {}); }, CLS); await sleep(2500);
    await V.page.waitForFunction(() => { const b = document.getElementById('find-erp-btn'); return b && b.offsetWidth > 0; }, null, { timeout: 30000 }).catch(() => {});
    await V.page.evaluate(() => document.getElementById('find-erp-btn').click()); await waitLine(V.cons, /§PROJ_PUSH_PERSIST|§PROJ_PUSH_ERR|§PROJ_PUSH_DEFER/, 90000, n0); await sleep(1500);
    const PID = await V.page.evaluate(async () => { const st = await window.ProjOrderState.shared(APP._SQL, () => APP.cachedFetch('../erp/ad_seed.db'), 'rqh'); const r = st.db.exec('SELECT c_project_id FROM c_project WHERE value=?', [APP.activeBuilding]); return r.length ? r[0].values[0][0] : null; });
    const len = async () => { const P = await ctx.newPage(); await P.goto(A.base + '/erp/sw.js').catch(() => {}); const n = await P.evaluate(async () => { const idb = await new Promise(r => { const q = indexedDB.open('glassbowl_kernel_ops', 2); q.onupgradeneeded = () => { const d = q.result; if (!d.objectStoreNames.contains('log')) d.createObjectStore('log'); if (!d.objectStoreNames.contains('ops')) d.createObjectStore('ops', { autoIncrement: true }); }; q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); if (!idb) return -1; return new Promise(res => { const c = idb.transaction('ops', 'readonly').objectStore('ops').count(); c.onsuccess = () => { idb.close(); res(c.result); }; c.onerror = () => res(-1); }); }); await P.close(); return n; };
    const before = await len();
    const r = await V.page.evaluate(async pid => { if (!window.APP.prepareMission) await APP.lazy('missionproc'); try { const x = await APP.prepareMission(pid, {}); return { error: x.error || null, refused_login: !!x.refused_login, prepared: x.prepared.length }; } catch (e) { return { thrown: String(e && e.message) }; } }, PID);
    const after = await len();
    const refused = r.refused_login && /Sign in to the ERP on this device first/.test(r.error || '');
    return { ok: refused && after === before, why: 'answer=' + JSON.stringify(r) + ' ledger ' + before + ' -> ' + after };
  } finally { await browser.close(); A.s.close(); }
}
