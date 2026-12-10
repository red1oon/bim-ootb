// ⚠ DO NOT REMOVE — WITNESS W-CONSTRUCTION-CHAIN, the warehouse half C1-C3 (prompts/NLP_GUIDED_CATEGORIES.md "CONSTRUCTION CHAIN"; WAREHOUSE STREAM item 5). READ viewer/tests/witness_construction_chain.log
//   after every run; the exit code is not evidence. C4 / C5 (the site walk's figures and "missing part", NL "Item 6") are judged here too, over the same store after C3.
// ISSUE THIS PROVES OR DISPROVES: the warehouse walk serves a CONSTRUCTION project with the model's own quantities and Malaysian rates, all as legacy records, nothing typed by hand:
//   C1 the products Packed In from the generator (capex/tools/td_products_sql.js --rates viewer/rates/cidb2024_my.json) == the cidb2024_my `materials` of the classes in the chosen storey's takeoff
//      (Value CIDB-<IfcClass>, the file's unit, the RM price on the RM price list, the Standard cost = RM x the SEED's own MYR->USD rate), and the Project's lines == that takeoff (one per class, the product of
//      ITS class, PlannedQty == qto_cache.qty)
//   C2 the Material Receipt(s) put exactly those quantities into the warehouse model's bins, one product per bin in the ROUTE's order (read here from m_bom_line.ordinal), every receipt Completed
//   C3 a pick of n lines (one short) reported by the phone -> n C_ProjectIssue rows (Completed), on-hand at each bin down by exactly the picked qty, the project's balance up by sum(qty x the Standard cost),
//      ONE Pick Task Request linked C_Project_ID with n Updates, Reported
//   C4 (Item 6) A.projectFigures == independent SQL per product (planned = SUM PlannedQty, issued = SUM of the COMPLETED issues; populated: one product 0 < issued < planned, one fully issued) and the phone's
//      HereOffers.materialFigure over that list for a REAL HHS Level 1 element of the part-issued class == the exact line; the same class on another storey -> null; a class with no line -> null
//   C5 (Item 6) "Is a part missing here?": yes -> the report names the element GUID / product / planned / issued; the pick offer asks the exact open qty; a fully issued product -> no pick offer;
//      A.applyMissingPart -> ONE Site Task Request (Reported, C_Project_ID, M_Product_ID, first Update line = the GUID), the same report again -> still ONE; pick:true -> ONE Pick Task mission whose ONE
//      line = that product, qty == planned - issued from the records (a second delivery is received first so the bin holds MORE than the shortfall: the qty can only be the shortfall, not the stock); again -> no new Request
// SCOPE: phase 1 = the REAL ERP page (erp/idempiere.html, headless Chromium, software GL) applies the generated Kernel 2Pack with its own Pack In (erp/pipo_packin.js through the model layer), exactly as
//   capex/tests/witness_td_products_kernel.js does; its store is exported to Node. Phase 2 = the REAL ERP model chain (erp/tests/dd_common.js over that store + erp/model_project.js + erp/model_projectissue.js),
//   the REAL viewer/mission_processor.js (constructionNeed / storeyTakeoff / draftConstructionProject / receiveConstruction / prepareProjectPickMission / applyPickReport), viewer/wh_route.js (route,
//   missionSteps, pickReport), the REAL buildings/HHS_Office_Federated_extracted.db qto_cache (Level 1) and buildings/warehouse_gardenworld.db (bins). The signed ledger is dd_common's op applier behind the
//   SAME A.requestLedger() surface (as W-PICK-MISSION). Not judged: the legacy PostgreSQL side of the CIDB pack (not written yet), the viewer page.
// RUN: node viewer/tests/witness_construction_chain.js
// MUTS handMapping (a hand table maps classes instead of the rate file's own key) -> C1 · receiptOneBin (every product received into the first bin) -> C2 · moveNotIssue (the report applied on the
//   Inventory-Move path instead of Issue to Project) -> C3 · issuedFromPlan (issued read from the plan) -> C4 · pickFullPlan (the pick qty = planned, issued ignored) -> C5 · twoRequests (no ref key) -> C5 (each must FAIL)
// VERDICT: §W-CONSTRUCTION-CHAIN checks=<n> fail=<n> red=<k>/6 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), LOG = path.join(__dirname, 'witness_construction_chain.log'), out = []; const S = m => { out.push(m); console.log(m); };
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const SQLJS = '/home/red1/bim-ootb/node_modules/sql.js';
const STOREY = 'Level 1', TPL = 'cidb2024_my', RATES = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/rates/cidb2024_my.json'), 'utf8'));
const MPsrc = fs.readFileSync(path.join(ROOT, 'viewer/mission_processor.js'), 'utf8');
const mustSub = (src, a, b) => { if (src.indexOf(a) < 0) throw new Error('mutant anchor not found: ' + a.slice(0, 60)); return src.replace(a, b); };
const MUTS = {
  handMapping: s => mustSub(s, "var M = (rates && rates.materials) || {}, need = [], skipped = [];\n      (takeoff || []).forEach(function (t) { var m = M[t.ifc_class]; if (!m) { skipped.push(t.ifc_class); return; } need.push({ cls: t.ifc_class, value: 'CIDB-' + t.ifc_class,",
    "var M = (rates && rates.materials) || {}, need = [], skipped = [], HAND = { IfcWallStandardCase: 'IfcWall', IfcFlowFitting: 'IfcFlowSegment' };\n      (takeoff || []).forEach(function (t) { var k = HAND[t.ifc_class] || t.ifc_class, m = M[k]; if (!m) { skipped.push(t.ifc_class); return; } need.push({ cls: t.ifc_class, value: 'CIDB-' + k,"),
  receiptOneBin: s => mustSub(s, "bin: String(bins[i]), wh:", "bin: String(bins[0]), wh:"),
  moveNotIssue: s => mustSub(s, "if (Number(q.r_requesttype_id) === Number(C.type.id) && q.c_project_id && !Number(q.ad_table_id || 0)) return applyProjectPicks(rep, o, C, q, out, refuse);", ""),
  issuedFromPlan: s => mustSub(s, "planned: Number(x.planned || 0), issued: iss }", "planned: Number(x.planned || 0), issued: Number(x.planned || 0) }"),
  pickFullPlan: s => mustSub(s, "open = Number(l.plannedqty) - issued;", "open = Number(l.plannedqty);"),
  twoRequests: s => mustSub(s, "var reqUU = await reportUU(o.kid || '', { mission: rep.mission, task: 'missing-request:' + rep.guid, at: rep.ref });", "var reqUU = crypto.randomUUID();") };
const HO = require(path.join(ROOT, 'viewer/here_offers.js'));

// ── phase 1: Pack In on the real ERP page ──
async function packIn(zip) {
  const xml = execFileSync('unzip', ['-p', zip, '*dict/PackOut.xml'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.css': 'text/css', '.wasm': 'application/wasm', '.sql': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]), fp = path.join(ROOT, p); fs.stat(fp, (e, st) => { if (e || st.isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(fp).pipe(res); }); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const br = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader'] }), page = await (await br.newContext({ serviceWorkers: 'block' })).newPage(), PL = [];
  page.on('console', m => PL.push(m.text())); page.on('pageerror', e => PL.push('PAGEERR ' + e));
  try {
    await page.goto('http://127.0.0.1:' + server.address().port + '/erp/idempiere.html?lang=en_US', { waitUntil: 'networkidle', timeout: 180000 });
    await page.waitForFunction(() => !!window.__idmpDb && !!window.AdCallout && !!window.ModelLayer && !!window.PipoPackIn && !!window.__crud, null, { timeout: 120000 });
    const r = await page.evaluate(xml => {
      const db = window.__idmpDb, env = window.__crud.withModelTrx((mq, e) => e), envC = Object.assign({}, env, { client: 11, org: 11 }), log = [];
      const res = window.PipoPackIn.apply(db, xml, { say: l => log.push(l), convertSql: window.AdCallout.convertSql, clientId: 11, model: { ML: window.ModelLayer, env: envC } });
      const u8 = db.export(); let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
      return { ok: res.ok, error: res.error, byTable: res.byTable, unresolved: res.unresolved, log: log.slice(0, 30), b64: btoa(s) };
    }, xml);
    return r;
  } finally { PL.filter(l => /PAGEERR|SEVERE/.test(l)).slice(0, 6).forEach(l => S('  page: ' + l.slice(0, 240))); await br.close(); server.close(); }
}

// ── phase 2: the chain on the ERP model layer in Node ──
async function world(bytes, mutSrc) {
  const C = require(path.join(ROOT, 'erp/tests/dd_common.js')), H = await C.boot({ bytes });
  require(path.join(ROOT, 'erp/model_project.js')); require(path.join(ROOT, 'erp/model_projectissue.js'));   // MProject / MProjectLine / MProjectIssue register into the ModelLayer (the ERP page loads them by their tags)
  const SQL = await require(SQLJS)(), wdb = new SQL.Database(fs.readFileSync(path.join(ROOT, 'buildings/warehouse_gardenworld.db'))), hdb = new SQL.Database(fs.readFileSync(path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db')));
  const win = global.window; win.ModelLayer = H.ML; win.WHRoute = require(path.join(ROOT, 'viewer/wh_route.js')); win.AdSiteTaskOverlay = require(path.join(ROOT, 'erp/ad_site_task_overlay.js'));
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'viewer/task_mission.js'), 'utf8').replace("typeof window !== 'undefined' ? window : null", 'window'));
  const RC = require(path.join(ROOT, 'erp/request_changed.js')), LED = [], login = { actor: 101, clientId: 11, orgId: 11, roleId: 102, session: 1 };
  const RL = { who: async () => login, guard: async () => ({ ok: true, who: login }), rows: (s, p) => H.q(s, p || []),
    ops: (id, changes, o) => { o = o || {}; return RC.requestOps(H.q, id, changes, { now: o.now, update_uu: o.update_uu, actor: login.actor, clientId: login.clientId, orgId: login.orgId }); },
    create: () => { throw new Error('not used'); }, commit: async ops => { LED.push(ops); H.apply(ops); return { committed: true, gid: 'g' + LED.length, verifyOk: true }; } };
  const LEVELS = ['AISLE_A', 'AISLE_B', 'AISLE_C', 'SITE'].map(s => ({ storey: s, floorZ: 0 }));
  const A = { db: true, DB_URL: '../buildings/warehouse_gardenworld.db', _SQL: true, lazy: async () => {}, requestLedger: async () => RL, status: { textContent: '' }, walkStoreyLevels: LEVELS,
    dbQuery: (sql, p) => { const r = wdb.exec(sql, p || [])[0]; return r ? r.values : []; } };
  win.ProjOrderState = { shared: async () => ({ db: H.db }) };
  vm.runInThisContext('(function(window){' + (mutSrc || MPsrc) + '\n;})')(win); win.setupMissionProcessor(A);
  const hq = (sql, p) => { const r = hdb.exec(sql, p || [])[0]; return r ? r.values : []; };
  return { H, A, RL, LED, wdb, hq };
}
const onhand = H => { const m = {}; H.q('SELECT m_locator_id l, m_product_id p, SUM(qtyonhand) q FROM m_storageonhand GROUP BY 1,2').forEach(r => { m[r.l + ':' + r.p] = Number(r.q); }); return m; };
const near = (a, b, t) => Math.abs(Number(a) - Number(b)) <= (t == null ? 1e-6 : t);

async function chain(bytes, mut) {
  const W = await world(bytes, mut ? MUTS[mut](MPsrc) : null), H = W.H, A = W.A, R = { mut };
  const logs = [], cl = console.log; console.log = (...a) => { const t = a.join(' '); if (/^§(CHAIN_|PICK_|PROJECT_FIGURES|MISSING_PART)/.test(t)) logs.push(t); }; R.logs = logs;
  try {
    // the independent truths: the takeoff (HHS qto_cache), the rate file, the seed's MYR->USD rate, the route order of the bins (m_bom_line.ordinal)
    R.take = W.hq('SELECT ifc_class, qty, uom FROM qto_cache WHERE storey=? AND rate_template=? ORDER BY ifc_class', [STOREY, TPL]).map(r => ({ cls: r[0], qty: Number(r[1]), uom: r[2] }));
    R.fx = Number(H.q("SELECT multiplyrate r FROM c_conversion_rate WHERE ad_client_id=11 AND c_currency_id=301 AND c_currency_id_to=100")[0].r);
    const ord = {}; W.wdb.exec("SELECT ordinal, element_ref FROM m_bom_line WHERE role='BIN' AND element_ref IS NOT NULL")[0].values.forEach(v => JSON.parse(v[1]).forEach(l => { ord[String(l)] = v[0]; }));
    R.route = Object.keys(ord).sort((a, b) => ord[a] - ord[b] || (a < b ? -1 : 1));
    R.prod = H.q("SELECT p.m_product_id id, p.value v, u.x12de355 u, (SELECT pp.pricestd FROM m_productprice pp JOIN m_pricelist_version v ON v.m_pricelist_version_id=pp.m_pricelist_version_id JOIN m_pricelist l ON l.m_pricelist_id=v.m_pricelist_id JOIN c_currency c ON c.c_currency_id=l.c_currency_id WHERE pp.m_product_id=p.m_product_id AND c.iso_code='MYR') rm, (SELECT c.currentcostprice FROM m_cost c JOIN m_costelement e ON e.m_costelement_id=c.m_costelement_id WHERE c.m_product_id=p.m_product_id AND c.c_acctschema_id=101 AND c.ad_org_id=0 AND e.costelementtype='M' AND e.costingmethod='S') std FROM m_product p LEFT JOIN c_uom u ON u.c_uom_id=p.c_uom_id WHERE p.value LIKE 'CIDB-%' ORDER BY p.value");
    // 1 the project from the takeoff
    const takeoff = A.storeyTakeoff(STOREY, TPL, W.hq), d = await A.draftConstructionProject({ storey: STOREY, takeoff, rates: RATES, model: 'HHS_Office_Federated' });
    R.draft = d; if (!d.ok) return R;
    const pid = d.project.id; R.lines = H.q('SELECT l.line, l.plannedqty q, p.value v FROM c_projectline l JOIN m_product p ON p.m_product_id=l.m_product_id WHERE l.c_project_id=? ORDER BY l.line', [pid]);
    // 2 the receipt(s)
    const oh0 = onhand(H), rc = await A.receiveConstruction(pid, {}); R.rc = rc; const oh1 = onhand(H);
    R.received = {}; Object.keys(oh1).forEach(k => { const dq = oh1[k] - (oh0[k] || 0); if (Math.abs(dq) > 1e-9) R.received[k] = dq; });
    R.receipts = rc.ok ? rc.receipts.map(x => H.q('SELECT docstatus s FROM m_inout WHERE m_inout_id=?', [x.id])[0]) : [];
    // 3 the pick: the first three products of the project, the third short (qty - 1); the phone's own report (wh_route.js missionSteps / pickReport)
    const first = H.q('SELECT m_product_id p FROM c_projectline WHERE c_project_id=? ORDER BY line LIMIT 3', [pid]).map(r => r.p);
    const pm = await A.prepareProjectPickMission(pid, { products: first }); R.pm = { error: pm.error, tasks: pm.tasks, link: pm.mission && pm.mission.mission.c_project_id };
    if (!pm.mission) return R;
    const MS = global.window.WHRoute.missionSteps(pm.mission), done = MS.steps.map((s, i) => ({ qty: i === MS.steps.length - 1 ? Number(s.line.qty) - 1 : Number(s.line.qty) }));
    const rep = global.window.WHRoute.pickReport(pm.mission, MS.steps, done, { by: 'phone', at: '2026-12-09T12:00:00.000Z' }); R.picks = rep.picks.map(p => ({ bin: p.bin, product: p.product, qty: p.qty }));
    const bal0 = Number(H.q('SELECT projectbalanceamt b FROM c_project WHERE c_project_id=?', [pid])[0].b || 0), oh2 = onhand(H), n0 = H.q('SELECT COUNT(*) n FROM c_projectissue WHERE c_project_id=?', [pid])[0].n;
    const ap = await A.applyPickReport(rep, { kid: 'KID-W' }); R.ap = { ok: ap.ok, refused: ap.refused, issued: ap.issued, status: ap.status, applied: ap.applied };
    R.issues = H.q('SELECT m_locator_id l, m_product_id p, movementqty q, docstatus s FROM c_projectissue WHERE c_project_id=? ORDER BY c_projectissue_id', [pid]).slice(n0);
    const oh3 = onhand(H); R.out = R.picks.map(p => ({ k: p.bin + ':' + p.product, d: (oh3[p.bin + ':' + p.product] || 0) - (oh2[p.bin + ':' + p.product] || 0) }));
    R.balD = Number(H.q('SELECT projectbalanceamt b FROM c_project WHERE c_project_id=?', [pid])[0].b || 0) - bal0;
    R.req = H.q("SELECT r.c_project_id cp, r.ad_table_id t, s.name st, (SELECT COUNT(*) FROM r_requestupdate u WHERE u.r_request_id=r.r_request_id) upd FROM r_request r JOIN r_status s ON s.r_status_id=r.r_status_id WHERE r.r_request_uu=?", [pm.request])[0];
    // 4 C4: the figures (HQ) and the phone's line over them. Truth = independent SQL over the same store.
    const F = await A.projectFigures(pid); R.fig = F.lines;
    R.figTruth = H.q("SELECT p.m_product_uu uu, p.m_product_id id, p.value v, SUM(l.plannedqty) pl, (SELECT COALESCE(SUM(i.movementqty),0) FROM c_projectissue i WHERE i.c_project_id=? AND i.m_product_id=p.m_product_id AND i.docstatus='CO') iss FROM c_projectline l JOIN m_product p ON p.m_product_id=l.m_product_id WHERE l.c_project_id=? AND l.isactive='Y' GROUP BY p.m_product_id ORDER BY p.m_product_id", [pid, pid]);
    const part = R.figTruth.find(t => Number(t.iss) > 0 && Number(t.iss) < Number(t.pl) - 1e-9), full = R.figTruth.find(t => Number(t.iss) > 0 && near(t.iss, t.pl));
    R.partCls = part && part.v.slice(5); R.fullCls = full && full.v.slice(5);
    const el = (cls, same) => { const r = W.hq("SELECT guid, ifc_class, element_name, storey FROM elements_meta WHERE ifc_class=? AND storey " + (same ? "=" : "<>") + " ? ORDER BY guid LIMIT 1", [cls, STOREY])[0]; return r ? { guid: r[0], cls: r[1], name: r[2], storey: r[3] } : null; };
    const file = { v: 1, mission: { id: 'M-SITE-W', project: d.project.value, materials: F.lines, figures_as_of: F.as_of }, tasks: [{ storey: STOREY }] };
    const noLineCls = (W.hq("SELECT DISTINCT ifc_class FROM elements_meta WHERE storey=? ORDER BY ifc_class", [STOREY]).map(r => r[0]).filter(c => !F.lines.some(l => l.cls === c)))[0];
    R.ePart = R.partCls && el(R.partCls, true); R.eOther = R.partCls && el(R.partCls, false); R.eFull = R.fullCls && el(R.fullCls, true); R.eNone = noLineCls && el(noLineCls, true); R.noLineCls = noLineCls;
    R.f1 = R.ePart && HO.materialFigure(R.ePart, file); R.f2 = R.eOther ? HO.materialFigure(R.eOther, file) : 'no-other-storey'; R.f3 = R.eNone ? HO.materialFigure(R.eNone, file) : 'no-class';
    // 5 C5: the offer chain (pure), then HQ's apply. A second delivery first, so the bin holds more than the shortfall.
    if (R.f1) {
      const off = HO.missingOffer(R.f1, R.ePart, file, null, '2026-12-10T09:00:00.000Z'), y1 = off.yes(); R.ask = off.ask; R.say1 = y1.say; R.rep1 = y1.report; R.kids = y1.offers.map(o => o.ask);
      const y2 = y1.offers[0] ? y1.offers[0].yes() : {}; R.rep2 = y2.report || null;
      const fF = R.eFull && HO.materialFigure(R.eFull, file); R.fullKids = fF ? HO.missingOffer(fF, R.eFull, file, null, 'x').yes().offers.length : null;
      const rc2 = await A.receiveConstruction(pid, {}); R.rc2 = rc2.ok;
      const pt0 = H.q("SELECT COUNT(*) n FROM r_request r JOIN r_requesttype t ON t.r_requesttype_id=r.r_requesttype_id WHERE r.c_project_id=? AND t.name='Pick Task'", [pid])[0].n;
      R.mp1 = await A.applyMissingPart(R.rep1, { kid: 'KID-P' }); R.mp1b = await A.applyMissingPart(R.rep1, { kid: 'KID-P' });
      R.mp2 = await A.applyMissingPart(R.rep2, { kid: 'KID-P' }); R.mp2b = await A.applyMissingPart(R.rep2, { kid: 'KID-P' });
      R.missReq = H.q("SELECT r.r_request_id id, t.name ty, s.name st, r.c_project_id cp, r.m_product_id mp, r.summary FROM r_request r JOIN r_requesttype t ON t.r_requesttype_id=r.r_requesttype_id JOIN r_status s ON s.r_status_id=r.r_status_id WHERE r.c_project_id=? AND r.summary LIKE 'Missing part:%'", [pid]);
      R.missUpd = R.missReq[0] ? H.q('SELECT result FROM r_requestupdate WHERE r_request_id=? ORDER BY r_requestupdate_id', [R.missReq[0].id]).map(u => u.result) : [];
      R.pickN = H.q("SELECT COUNT(*) n FROM r_request r JOIN r_requesttype t ON t.r_requesttype_id=r.r_requesttype_id WHERE r.c_project_id=? AND t.name='Pick Task'", [pid])[0].n - pt0;
      R.shortTruth = Number(part.pl) - Number(part.iss); R.partId = part.id;
      R.onhandAtPick = R.mp2 && R.mp2.mission ? Number((H.q('SELECT SUM(qtyonhand) q FROM m_storageonhand WHERE m_locator_id=? AND m_product_id=?', [Number(R.mp2.mission.tasks[0].pick.bin), part.id])[0] || {}).q) : null;
      R.mpLines = R.mp2 && R.mp2.mission ? R.mp2.mission.tasks.map(t => ({ product: t.pick.product, qty: t.pick.qty, bin: t.pick.bin })) : null;
    }
  } catch (e) { R.err = e.stack.split('\n').slice(0, 3).join(' | '); } finally { console.log = cl; }
  return R;
}
const J = {
  C1: R => { if (!R.draft || !R.draft.ok) return [false, 'no project: ' + JSON.stringify(R.draft || R.err)];
    const want = R.take.filter(t => RATES.materials[t.cls]).map(t => 'CIDB-' + t.cls), got = R.prod.map(p => p.v), badP = R.prod.filter(p => { const m = RATES.materials[p.v.slice(5)]; return !m || p.u !== m.unit || !near(p.rm, m.rate, 1e-9) || !near(p.std, m.rate * R.fx, 0.00005 + 1e-9); });
    const badL = R.take.filter(t => RATES.materials[t.cls]).filter((t, i) => { const l = R.lines[i]; return !l || l.v !== 'CIDB-' + t.cls || !near(l.q, t.qty, 1e-9); });
    return [want.length > 0 && JSON.stringify(got) === JSON.stringify(want.slice().sort()) && !badP.length && R.lines.length === want.length && !badL.length,
      'products ' + got.length + ' want ' + want.length + ' (the storey\'s classes in the rate file) · unit/RM/std bad ' + JSON.stringify(badP.slice(0, 3)) + ' (std = RM x the seed\'s ' + R.fx + ') · project lines ' + R.lines.length + ' bad ' + JSON.stringify(badL.slice(0, 3).map(t => t.cls)) + ' · e.g. ' + JSON.stringify(R.lines.slice(0, 3))]; },
  C2: R => { if (!R.rc || !R.rc.ok) return [false, 'no receipt: ' + JSON.stringify(R.rc || R.err)];
    const want = {}; R.lines.forEach((l, i) => { const p = R.prod.find(x => x.v === l.v); want[R.route[i] + ':' + p.id] = Number(l.q); });
    const ks = Object.keys(want), bad = ks.filter(k => !near(R.received[k], want[k], 1e-9)), extra = Object.keys(R.received).filter(k => !(k in want));
    return [ks.length === R.lines.length && !bad.length && !extra.length && R.receipts.length > 0 && R.receipts.every(x => x && x.s === 'CO'),
      'received ' + Object.keys(R.received).length + ' (bin:product) rows, want ' + ks.length + ' in route order ' + R.route.slice(0, R.lines.length).join(',') + ' · wrong ' + JSON.stringify(bad.slice(0, 3).map(k => [k, R.received[k], want[k]])) + ' · extra ' + JSON.stringify(extra.slice(0, 3)) + ' · receipts ' + R.receipts.length + ' ' + JSON.stringify(R.receipts.map(x => x && x.s))]; },
  C3: R => { if (!R.picks) return [false, 'no pick: ' + JSON.stringify(R.pm || R.err)];
    const n = R.picks.length, std = id => Number((R.prod.find(p => p.id === id) || {}).std), wantBal = R.picks.reduce((s, p) => s + p.qty * std(p.product), 0);
    const ok = R.issues.length === n && R.issues.every((x, i) => x.s === 'CO' && String(x.l) === String(R.picks[i].bin) && x.p === R.picks[i].product && near(x.q, R.picks[i].qty)) && R.out.every((o, i) => near(o.d, -R.picks[i].qty)) && near(R.balD, wantBal, 1e-4) &&
      R.req && Number(R.req.cp) === Number(R.lines.length ? R.req.cp : 0) && !Number(R.req.t || 0) && R.req.st === 'Reported' && Number(R.req.upd) >= n;
    return [n === 3 && ok, 'picks ' + JSON.stringify(R.picks) + ' -> issues ' + JSON.stringify(R.issues) + ' · on-hand moves ' + JSON.stringify(R.out) + ' · balance +' + R.balD.toFixed(4) + ' want ' + wantBal.toFixed(4) + ' (sum qty x Standard cost) · Request ' + JSON.stringify(R.req) + ' · apply ' + JSON.stringify(R.ap)]; },
  C4: R => { if (!R.fig || !R.figTruth || !R.figTruth.length) return [false, 'INCONCLUSIVE no figures: ' + JSON.stringify(R.err || null)];
    if (!R.partCls || !R.fullCls) return [false, 'INCONCLUSIVE the population lacks a part-issued or a fully issued product: ' + JSON.stringify(R.figTruth)];
    const bad = R.figTruth.filter(t => { const f = R.fig.find(x => x.id === (t.uu || 'P' + t.id)); return !f || !near(f.planned, t.pl, 1e-9) || !near(f.issued, t.iss, 1e-9) || (t.v.indexOf('CIDB-') === 0 ? f.cls !== t.v.slice(5) : !!f.cls); });
    const pt = R.figTruth.find(t => t.v === 'CIDB-' + R.partCls), want = R.ePart ? (R.fig.find(x => x.cls === R.partCls).name + ': ' + (+Number(pt.pl).toFixed(4)) + ' ' + String(R.fig.find(x => x.cls === R.partCls).uom).toLowerCase() + ' planned, ' + (+Number(pt.iss).toFixed(4)) + ' issued.') : null;
    const ok = R.fig.length === R.figTruth.length && !bad.length && !!R.ePart && R.f1 && R.f1.text === want && (R.f2 === null || R.f2 === 'no-other-storey') && (R.f3 === null || R.f3 === 'no-class');
    return [ok, 'figures ' + R.fig.length + ' of ' + R.figTruth.length + ' products, bad ' + JSON.stringify(bad.slice(0, 3)) + ' · part-issued ' + R.partCls + ' ' + JSON.stringify(pt) + ' · fully issued ' + R.fullCls + ' · line at ' + (R.ePart && R.ePart.guid) + ' (' + STOREY + ') ' + JSON.stringify(R.f1 && R.f1.text) + ' want ' + JSON.stringify(want) +
      ' · same class on ' + JSON.stringify(R.eOther && R.eOther.storey) + ' -> ' + JSON.stringify(R.f2) + ' · ' + R.noLineCls + ' (no line) -> ' + JSON.stringify(R.f3)]; },
  C5: R => { if (!R.rep1) return [false, 'INCONCLUSIVE no figure to offer on: ' + JSON.stringify(R.err || null)];
    const p = R.rep1, wantAsk = 'Do you want to request the missing part? ' + (+R.shortTruth.toFixed(4)) + ' ' + String(p.uom).toLowerCase() + ' of ' + p.name + ' not yet issued.';
    const repOk = p.kind === 'missing-part' && p.guid === R.ePart.guid && p.pick === false && p.planned === R.fig.find(x => x.cls === R.partCls).planned && p.issued === R.fig.find(x => x.cls === R.partCls).issued && R.rep2 && R.rep2.pick === true && R.rep2.ref === p.ref;
    const req = R.missReq || [], u = R.missUpd || [];
    const reqOk = req.length === 1 && req[0].ty === 'Site Task' && req[0].st === 'Reported' && Number(req[0].mp) === Number(R.partId) && Number(req[0].cp) > 0 && String(u[0] || '').split('\n')[0] === R.ePart.guid && R.mp1.created && !R.mp1b.created && R.mp1b.dup >= 1;
    const pickOk = R.mpLines && R.mpLines.length === 1 && Number(R.mpLines[0].product) === Number(R.partId) && near(R.mpLines[0].qty, R.shortTruth, 1e-9) && R.onhandAtPick > R.shortTruth + 1e-9 && R.pickN === 1 && u.filter(x => /^Pick requested/.test(x)).length === 1;
    return [repOk && R.ask === 'Is a part missing here?' && R.kids.length === 1 && R.kids[0] === wantAsk && R.fullKids === 0 && reqOk && pickOk,
      'ask ' + JSON.stringify(R.ask) + ' -> ' + JSON.stringify(R.say1) + ' report ' + JSON.stringify({ guid: p.guid, product: p.product, planned: p.planned, issued: p.issued, pick: p.pick }) + ' · child ' + JSON.stringify(R.kids) + ' want ' + JSON.stringify(wantAsk) + ' · fully issued children ' + R.fullKids +
      ' · Requests ' + JSON.stringify(req) + ' updates ' + JSON.stringify(u) + ' · apply ' + JSON.stringify([R.mp1, R.mp1b, R.mp2, R.mp2b].map(x => x && { created: x.created, pick: x.pick, qty: x.qty, dup: x.dup, refused: x.refused })) +
      ' · pick lines ' + JSON.stringify(R.mpLines) + ' shortfall ' + R.shortTruth + ' on-hand at the bin ' + R.onhandAtPick + ' · new Pick Task Requests ' + R.pickN]; } };

(async () => {
  let checks = 0, fail = 0, red = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wcc_')), zip = path.join(tmp, 'cidb_kernel.zip');
    const gen = execFileSync(process.execPath, [path.join(ROOT, 'capex/tools/td_products_sql.js'), '--rates', path.join(ROOT, 'viewer/rates/cidb2024_my.json'), '--takeoff', path.join(ROOT, 'buildings/HHS_Office_Federated_extracted.db'), '--storey', STOREY, '--zip', zip], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const P = await packIn(zip); S('§CHAIN_PACKIN ok=' + P.ok + ' error=' + (P.error || '') + ' byTable=' + JSON.stringify(P.byTable) + ' unresolved=' + JSON.stringify(P.unresolved));
    P.log.slice(0, 8).forEach(l => S('  ' + String(l).slice(0, 200)));
    if (!P.ok) throw new Error('Pack In failed: ' + P.error);
    const bytes = Buffer.from(P.b64, 'base64');
    const R = await chain(bytes, null); (R.logs || []).slice(0, 40).forEach(l => S('  ' + l.slice(0, 300))); if (R.err) S('§WITNESS_ERR ' + R.err);
    if (!R.take || !R.take.length) S('§W-CONSTRUCTION-CHAIN VACUOUS no takeoff rows for ' + STOREY);
    for (const k of ['C1', 'C2', 'C3', 'C4', 'C5']) { let v; try { v = J[k](R); } catch (e) { v = [false, 'not judged: ' + e.message]; } ck(k, v[0], v[1]); }
    for (const [mut, k] of [['handMapping', 'C1'], ['receiptOneBin', 'C2'], ['moveNotIssue', 'C3'], ['issuedFromPlan', 'C4'], ['pickFullPlan', 'C5'], ['twoRequests', 'C5']]) {
      let v; try { const M = await chain(bytes, mut); v = J[k](M); } catch (e) { v = [false, 'threw ' + e.message]; }
      if (!v[0]) red++; S('RED ' + mut + ' ' + k + ' ' + (!v[0] ? 'caught' : 'NOT CAUGHT') + ' :: ' + (v[1].length > 900 ? v[1].slice(0, 300) + ' … ' + v[1].slice(-600) : v[1]));
    }
  } catch (e) { S('§WITNESS_ERR ' + (e.stack || e)); fail++; }
  S('§W-CONSTRUCTION-CHAIN checks=' + checks + ' fail=' + fail + ' red=' + red + '/6 verdict=' + (!checks ? 'INCONCLUSIVE' : fail || red < 6 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
