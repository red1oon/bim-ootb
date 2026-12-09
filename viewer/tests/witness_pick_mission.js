// ⚠ DO NOT REMOVE — WITNESS W-PICK-MISSION (prompts/NLP_GUIDED_CATEGORIES.md "PICK AS A MISSION"; spec: the owner's decision 2026-12-09 "Make it a real record"). READ viewer/tests/witness_pick_mission.log after every run; the exit code is not evidence.
// ISSUES THIS PROVES OR DISPROVES (each check names its own):
//   Before this order the warehouse pick walk's movement was NOT an ERP record (drafted + completed in the walk's own op log, stock = the walk's own fold), so a "Pick Task" Request had nothing real to point at and the
//   phone held stock truth. Now: HQ drafts an ordinary Inventory Move in the ERP's ledger, ONE Pick Task Request points at it, the mission file carries one task per line in the route's order, the phone reports, HQ applies
//   the report through the ERP's own Complete (MMovement.completeIt) and the stock truth is the ERP's. Nothing here is a screenshot: rows, ops and quantities.
// SCOPE: the REAL erp/model_layer.js + model_movement.js (+ the whole ERP model chain dd_common.boot loads) over the REAL seed erp/ad_seed.db (GardenWorld) in sql.js; the REAL viewer/mission_processor.js (A.pickDraftLines /
//   draftPickMovement / preparePickMission / prepareMovementMission / applyPickReport), the REAL erp/request_changed.js rules, erp/ad_site_task_overlay.js, viewer/task_mission.js validate, viewer/wh_route.js (route, missionSteps,
//   pickReport) and the REAL warehouse model buildings/warehouse_gardenworld.db (bins + walk tree). The signed IndexedDB ledger is replaced by dd_common's op applier (H.apply) behind the SAME A.requestLedger() surface
//   (rows / ops / commit), counting every committed group; that funnel and the browser page (P-PICK-MISSION) are NOT judged here.
// RUN: node viewer/tests/witness_pick_mission.js
//   M1 the draft is ONE ERP M_Movement (DR) with exactly the walk's own lines (min(m_movementline 100 qty, qtyonhand)), written as ONE signed group, DocumentNo from the sequence
//   M2 ONE Pick Task Request (type 990002, status Prepared) linked by AD_Table_ID 323 + Record_ID = the movement; a second prepare of the same move finds it, never a second
//   M3 the mission file: tasks == the route's bins in order (the independent sort), x,y = the bin's centre in the model, seq 1..n, the file validates (refused=0), every task carries its line's qty / product / bin
//   M4 a report of n picks (one short): n Updates with the EXACT Results, MovementQty == picked, DocStatus CO, on-hand moved by exactly the picked qty (from -, to +), M_Transaction M-/M+ per line, the Request Reported,
//      and NO walk-own op (ENACT_MOVE / SET_STATUS) anywhere in the ledger, and the Complete POSTED as the ERP's own Complete does (AD_SysConfig CLIENT_ACCOUNTING = 'I', DocumentEngine.java:349-370): Posted=Y and the Fact_Acct rows of the
//      movement (count, DR == CR, the same rows) equal the same Complete run through the ERP's own path (header + lines saved by the model layer, DocAction through ML.run) in a fresh world
//   M5 the same report applied again changes nothing (no group, no Update, no transaction, no stock)
//   MUTS reqPerPick (a Request per pick) -> M2 · stockOnPhone (the walk's own ENACT_MOVE + SET_STATUS kept) -> M4 · completeTwice (the report applied again: no de-duplication, no DR guard) -> M5 · noPost (the HQ Complete does not post: CLIENT_ACCOUNTING read as Q) -> M4
// VERDICT: §W-PICK-MISSION checks=<n> fail=<n> red=<k>/4 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const LOG = path.join(__dirname, 'witness_pick_mission.log'), out = []; const S = m => { out.push(m); console.log(m); };
const MPsrc = fs.readFileSync(path.join(ROOT, 'viewer/mission_processor.js'), 'utf8');
const KID = 'KID-PHONE', LEVELS = ['AISLE_A', 'AISLE_B', 'AISLE_C', 'SITE'].map(s => ({ storey: s, floorZ: 0 }));

// one fresh world: the ERP seed + model chain (dd_common), the warehouse model, the page stubs the processor reads
async function world(mutSrc) {
  const C = require(path.join(ROOT, 'erp/tests/dd_common.js')), H = await C.boot();
  const SQLJS = H.db.constructor ? null : null; void SQLJS;
  const initSqlJs = require('/home/red1/bim-ootb/node_modules/sql.js'), SQL = await initSqlJs();
  const wdb = new SQL.Database(fs.readFileSync(path.join(ROOT, 'buildings/warehouse_gardenworld.db')));
  const win = global.window;
  win.ModelLayer = H.ML; win.WHRoute = require(path.join(ROOT, 'viewer/wh_route.js')); win.AdSiteTaskOverlay = require(path.join(ROOT, 'erp/ad_site_task_overlay.js'));
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, 'viewer/task_mission.js'), 'utf8').replace("typeof window !== 'undefined' ? window : null", 'window'));   // root.TaskMission
  const RC = require(path.join(ROOT, 'erp/request_changed.js'));
  const LED = [];   // every committed group (the ledger funnel, counted)
  const login = { actor: 101, clientId: 11, orgId: 11, roleId: 102, session: 1 };
  const RL = {
    who: async () => login, guard: async () => ({ ok: true, who: login }), rows: (s, p) => H.q(s, p || []),
    ops: (id, changes, o) => { o = o || {}; return RC.requestOps(H.q, id, changes, { now: o.now, update_uu: o.update_uu, actor: login.actor, clientId: login.clientId, orgId: login.orgId }); },
    create: () => { throw new Error('not used'); },
    commit: async ops => { LED.push(ops); H.apply(ops); return { committed: true, gid: 'g' + LED.length, verifyOk: true }; } };
  const walkDb = wdb;
  const A = { db: true, DB_URL: '../buildings/warehouse_gardenworld.db', _SQL: true, lazy: async () => {}, requestLedger: async () => RL, status: { textContent: '' },
    walkStoreyLevels: LEVELS,
    dbQuery: (sql, p) => { const r = walkDb.exec(sql, p || [])[0]; return r ? r.values : []; } };
  win.ProjOrderState = { shared: async () => ({ db: H.db }) };
  const root = {}; vm.runInThisContext('(function(window){' + (mutSrc || MPsrc) + '\n;})')(Object.assign(win, {}));
  win.setupMissionProcessor(A);
  return { H, A, RL, LED, wdb, login };
}
const all = (db, q, p) => { const r = db.exec(q, p || [])[0]; return r ? r.values.map(v => Object.fromEntries(r.columns.map((c, i) => [c.toLowerCase(), v[i]]))) : []; };

// the independent truths, computed from the data and the spec text, never from the code under test
function truth(W) {
  const H = W.H, seedQ = H.q('SELECT movementqty AS q FROM m_movementline WHERE m_movementline_id=100')[0].q, to = H.q("SELECT m_locator_id AS id FROM m_locator WHERE value='HQ Transit'")[0].id;
  const lines = H.q('SELECT m_product_id, m_locator_id, qtyonhand FROM m_storageonhand WHERE (m_locator_id=101 AND m_product_id IN (123,127)) OR (m_locator_id=102 AND m_product_id=123) ORDER BY m_locator_id, m_product_id')
    .map((r, i) => ({ line: (i + 1) * 10, p: r.m_product_id, from: r.m_locator_id, to, qty: Math.min(seedQ, r.qtyonhand) }));
  // the route: walk order of the bins = m_bom_line.ordinal of the BIN line holding the locator (ties: the line number), bins' centres from the model
  const bom = all(W.wdb, "SELECT ordinal, element_ref FROM m_bom_line WHERE role='BIN' AND element_ref IS NOT NULL");
  const ord = {}; bom.forEach(b => JSON.parse(b.element_ref).forEach(l => { ord[String(l)] = b.ordinal; }));
  const order = lines.slice().sort((a, b) => (ord[a.from] - ord[b.from]) || (a.line - b.line));
  const ctr = {}; all(W.wdb, "SELECT m.guid AS g, t.center_x AS x, t.center_y AS y FROM elements_meta m JOIN element_transforms t ON t.guid=m.guid WHERE m.ifc_class='IfcBuildingElementProxy'").forEach(r => { ctr[r.g] = [r.x, r.y]; });
  const pn = {}, ln = {}; H.q('SELECT m_product_id AS id, name FROM m_product').forEach(r => { pn[r.id] = r.name; }); H.q('SELECT m_locator_id AS id, value FROM m_locator').forEach(r => { ln[r.id] = r.value; });
  return { lines, order, ctr, pn, ln, seedQ, to };
}
const onhand = H => { const m = {}; H.q('SELECT m_locator_id l, m_product_id p, SUM(qtyonhand) q FROM m_storageonhand GROUP BY 1,2').forEach(r => { m[r.l + ':' + r.p] = Number(r.q); }); return m; };
const factsOf = (H, id) => { const rows = H.q('SELECT c_acctschema_id s, account_id a, amtsourcedr sd, amtsourcecr sc, amtacctdr d, amtacctcr c FROM fact_acct WHERE ad_table_id=323 AND record_id=?', [id]);
  return { n: rows.length, dr: rows.reduce((x, r) => x + Number(r.d || 0), 0), cr: rows.reduce((x, r) => x + Number(r.c || 0), 0), set: rows.map(r => [r.s, r.a, r.sd, r.sc, r.d, r.c].join('|')).sort(), posted: (H.q('SELECT posted FROM m_movement WHERE m_movement_id=?', [id])[0] || {}).posted }; };
// the SAME Complete through the ERP's own path (the window: header + lines saved by the model layer, then the DocAction through ML.run) in a fresh world - what the viewer's HQ must equal
async function refFacts(picks) {
  const W = await world(null), H = W.H; let r = H.save('m_movement', { AD_Org_ID: 11, C_DocType_ID: 143, MovementDate: H.TODAY, DocAction: 'CO' }); const mid = H.lastId('m_movement');
  picks.forEach((p, i) => { if (p.qty > 0) H.save('m_movementline', { m_movement_id: mid, ad_org_id: 11, line: (i + 1) * 10, m_product_id: p.p, m_locator_id: p.from, m_locatorto_id: p.to, movementqty: p.qty }); });
  const co = H.docAction('m_movement', mid, 'CO'); return Object.assign({ ok: co.ok && r.ok }, factsOf(H, mid));
}
const counts = H => ({ upd: H.q('SELECT COUNT(*) n FROM r_requestupdate')[0].n, trx: H.q('SELECT COUNT(*) n FROM m_transaction')[0].n, req: H.q('SELECT COUNT(*) n FROM r_request')[0].n, act: H.q('SELECT COUNT(*) n FROM r_requestaction')[0].n, mv: H.q('SELECT COUNT(*) n FROM m_movement')[0].n, st: JSON.stringify(onhand(H)) });

// the phone's half: the steps of the mission file in its order, a pick per step (the third pick short), the report the phone would queue
function phone(file, W, T, picked) {
  const R = W.A.window = global.window.WHRoute, MS = R.missionSteps(file), done = MS.steps.map((s, i) => ({ qty: picked(s, i) }));
  return { MS, rep: R.pickReport(file, MS.steps, done, { by: 'phone', at: '2026-12-09T10:00:00.000Z' }), done };
}

async function scenario(mutSrc, mutName) {
  const W = await world(mutSrc), H = W.H, T = truth(W), R = { mut: mutName || null };
  const logs = [], cl = console.log; console.log = (...a) => { const t = a.join(' '); if (/^§(PICK_|REPORT_DUP|MISSION_PREPARE_ROWS)/.test(t)) logs.push(t); }; R.logs = logs;
  try {
  R.T = T; R.before = counts(H); R.oh0 = onhand(H); R.led0 = W.LED.length;
  // HQ: draft + prepare (the pick lens)
  const res = await W.A.preparePickMission({}); R.prep = res; R.ledPrep = W.LED.slice(R.led0); R.cPrep = counts(H);
  R.movement = res.movement ? H.q('SELECT * FROM m_movement WHERE m_movement_id=?', [res.movement.id])[0] : null;
  R.mlines = res.movement ? H.q('SELECT * FROM m_movementline WHERE m_movement_id=? ORDER BY line', [res.movement.id]) : [];
  R.reqs = H.q('SELECT * FROM r_request WHERE r_requesttype_id=990002');
  R.reqsNew = H.q('SELECT COUNT(*) n FROM r_request')[0].n - R.before.req;
  // a second prepare of the same move
  const again = res.movement ? await W.A.prepareMovementMission(res.movement.id, {}) : null; R.again = again; R.reqsAfterAgain = H.q('SELECT COUNT(*) n FROM r_request')[0].n - R.before.req;
  R.file = res.mission || null;
  // the phone walks the file, picks all but the last-in-route short (qty - 2), reports
  if (R.file) {
    const ph = phone(R.file, W, T, (s, i) => (i === 2 ? Math.max(1, s.line.qty - 2) : s.line.qty)); R.ph = ph; R.rep = ph.rep;
    R.led1 = W.LED.length; R.c1 = counts(H); R.oh1 = onhand(H);
    R.apply1 = await W.A.applyPickReport(ph.rep, { kid: KID }); R.ledApply = W.LED.slice(R.led1);
    R.c2 = counts(H); R.oh2 = onhand(H); R.led2 = W.LED.length;
    R.apply2 = await W.A.applyPickReport(ph.rep, { kid: KID }); R.led3 = W.LED.length; R.c3 = counts(H); R.oh3 = onhand(H);
    R.updates = H.q('SELECT result FROM r_requestupdate WHERE r_request_id=? ORDER BY r_requestupdate_id', [R.reqs[0] && R.reqs[0].r_request_id]).map(r => r.result);
    R.facts = factsOf(H, res.movement.id); R.ref = await refFacts(R.rep.picks.map((p, i) => ({ qty: p.qty, p: R.T.order[i].p, from: R.T.order[i].from, to: R.T.order[i].to })));
    R.mlines2 = H.q('SELECT * FROM m_movementline WHERE m_movement_id=? ORDER BY line', [res.movement.id]);
    R.mv2 = H.q('SELECT * FROM m_movement WHERE m_movement_id=?', [res.movement.id])[0];
    R.trx = H.q('SELECT movementtype, m_locator_id, m_product_id, movementqty FROM m_transaction WHERE m_movementline_id IN (SELECT m_movementline_id FROM m_movementline WHERE m_movement_id=?) ORDER BY m_transaction_id', [res.movement.id]);
    R.req2 = H.q('SELECT r.*, s.name AS sname FROM r_request r JOIN r_status s ON s.r_status_id=r.r_status_id WHERE r.r_request_id=?', [R.reqs[0] && R.reqs[0].r_request_id])[0];
  }
  R.walkOps = W.LED.reduce((n, g) => n + g.filter(o => o.op_type === 'ENACT_MOVE' || o.op_type === 'SET_STATUS').length, 0);
  } finally { console.log = cl; }
  return R;
}

function judges() {
  return {
    M1: R => { const T = R.T, m = R.movement, L = R.mlines, g = R.ledPrep, draftGroup = g[0] || [];
      const want = T.lines.map(l => [l.line, l.p, l.from, l.to, l.qty].join('|')), got = L.map(l => [l.line, l.m_product_id, l.m_locator_id, l.m_locatorto_id, Number(l.movementqty)].join('|'));
      const mk = draftGroup.filter(o => o.op_type === 'CRUD_CREATE' && o.table === 'm_movement').length, ml = draftGroup.filter(o => o.op_type === 'CRUD_CREATE' && o.table === 'm_movementline').length;
      return [!!m && m.docstatus === 'DR' && JSON.stringify(got) === JSON.stringify(want) && mk === 1 && ml === T.lines.length && !!m.documentno && R.cPrep.mv === R.before.mv + 1 && R.prep.drafted === true,
        'movement ' + (m && m.documentno) + ' ' + (m && m.docstatus) + ' lines ' + JSON.stringify(got) + ' want ' + JSON.stringify(want) + ' · draft group has ' + mk + ' header + ' + ml + ' lines (groups before the Request: ' + g.length + ')']; },
    M2: R => { const r = R.reqs[0], ok = R.reqs.length === 1 && R.reqsNew === 1 && R.reqsAfterAgain === 1 && !!r && Number(r.ad_table_id) === 323 && Number(r.record_id) === Number(R.movement && R.movement.m_movement_id) && Number(r.r_status_id) === 990002 && r.processed === 'N' && R.again && R.again.created === false && R.again.request === r.r_request_uu;
      return [!!ok, 'Pick Task requests ' + R.reqs.length + ' (new rows ' + R.reqsNew + ', after a 2nd prepare ' + R.reqsAfterAgain + ') link ' + (r && (r.ad_table_id + '/' + r.record_id)) + ' want 323/' + (R.movement && R.movement.m_movement_id) + ' status ' + (r && r.r_status_id) + ' (990002 = Prepared) · 2nd prepare created=' + (R.again && R.again.created)]; },
    M3: R => { const T = R.T, f = R.file, tk = f ? f.tasks : [], V = global.window.TaskMission.validate(f, LEVELS);
      const want = T.order.map(l => String(l.from)), got = tk.map(t => t.guid), pos = tk.every((t, i) => T.ctr[t.guid] && t.x === T.ctr[t.guid][0] && t.y === T.ctr[t.guid][1] && t.seq === i + 1);
      const lineOk = tk.every((t, i) => t.pick && t.pick.qty === T.order[i].qty && t.pick.product === T.order[i].p && String(t.pick.bin) === String(T.order[i].from) && t.pick.product_name === T.pn[T.order[i].p] && t.pick.bin_name === T.ln[T.order[i].from] && t.type === '12d66fa5-aeca-478f-9327-b2a9bd50c5b0' && t.id.split('#')[0] === R.reqs[0].r_request_uu);
      return [!!f && tk.length === T.lines.length && JSON.stringify(got) === JSON.stringify(want) && pos && lineOk && V.ok && V.refused.length === 0 && f.mission.kind === 'pick' && Number(f.mission.movement.id) === Number(R.movement.m_movement_id),
        'tasks ' + got.join(',') + ' want ' + want.join(',') + ' · positions ' + pos + ' · lines ' + lineOk + ' · validate ok=' + V.ok + ' refused=' + V.refused.length]; },
    M4: R => { const T = R.T, rep = R.rep, a = R.apply1, ord = T.order, pk = rep ? rep.picks : [];
      const results = ord.map((l, i) => pk[i].qty + ' ' + T.pn[l.p] + ' picked at ' + T.ln[l.from] + (pk[i].qty < l.qty ? ' (short, ' + (l.qty - pk[i].qty) + ' open)' : ''));
      const qtyOk = ord.every((l, i) => { const ml = R.mlines2.filter(x => Number(x.line) === l.line)[0]; return ml && Number(ml.movementqty) === pk[i].qty; });
      const d = {}; ord.forEach((l, i) => { d[l.from + ':' + l.p] = (d[l.from + ':' + l.p] || 0) - pk[i].qty; d[l.to + ':' + l.p] = (d[l.to + ':' + l.p] || 0) + pk[i].qty; });
      const keys = Object.keys(d), stockOk = keys.every(k => (R.oh2[k] || 0) - (R.oh1[k] || 0) === d[k]) && Object.keys(R.oh2).filter(k => keys.indexOf(k) < 0).every(k => R.oh2[k] === R.oh1[k]);
      const trxOk = ord.every((l, i) => R.trx.filter(t => t.movementtype === 'M-' && String(t.m_locator_id) === String(l.from) && t.m_product_id === l.p && Number(t.movementqty) === -pk[i].qty).length >= 1 && R.trx.filter(t => t.movementtype === 'M+' && String(t.m_locator_id) === String(l.to) && t.m_product_id === l.p && Number(t.movementqty) === pk[i].qty).length >= 1);
      const shortN = pk.filter((p, i) => p.qty < ord[i].qty).length, F = R.facts, RF = R.ref;
      const postOk = !!F && !!RF && RF.n > 0 && F.posted === 'Y' && RF.posted === 'Y' && F.n === RF.n && Math.abs(F.dr - F.cr) < 1e-6 && Math.abs(F.dr - RF.dr) < 1e-6 && Math.abs(F.cr - RF.cr) < 1e-6 && JSON.stringify(F.set) === JSON.stringify(RF.set);
      return [!!a && a.ok === true && JSON.stringify(R.updates) === JSON.stringify(results) && qtyOk && R.mv2.docstatus === 'CO' && stockOk && trxOk && shortN === 1 && R.req2.sname === 'Reported' && R.walkOps === 0 && a.completed === true && postOk,
        'updates ' + JSON.stringify(R.updates) + ' want ' + JSON.stringify(results) + ' · movementqty ' + qtyOk + ' · docstatus ' + R.mv2.docstatus + ' · stock delta exact ' + stockOk + ' (' + keys.map(k => k + '=' + d[k]).join(' ') + ') · M-/M+ ' + trxOk + ' · request ' + (R.req2 && R.req2.sname) + ' · walk-own ops in the ledger ' + R.walkOps + ' · POSTED ' + (F && F.posted) + ' facts ' + (F && F.n) + ' (DR ' + (F && F.dr) + ' CR ' + (F && F.cr) + ') vs the ERP path ' + (RF && RF.n) + ' facts (DR ' + (RF && RF.dr) + ' CR ' + (RF && RF.cr) + ') same set ' + (!!F && !!RF && JSON.stringify(F.set) === JSON.stringify(RF.set))]; },
    M5: R => { const a = R.apply2, same = JSON.stringify(R.c2) === JSON.stringify(R.c3) && R.led2 === R.led3 && JSON.stringify(R.oh2) === JSON.stringify(R.oh3);
      return [!!a && same && a.applied === 0 && a.dup === R.rep.picks.length && a.completed === false, 'second apply: groups ' + R.led2 + '->' + R.led3 + ' · updates ' + R.c2.upd + '->' + R.c3.upd + ' · transactions ' + R.c2.trx + '->' + R.c3.trx + ' · stock same ' + (JSON.stringify(R.oh2) === JSON.stringify(R.oh3)) + ' · applied=' + (a && a.applied) + ' dup=' + (a && a.dup) + ' completed=' + (a && a.completed)]; } };
}

function mutate(src, edits) { return edits.reduce((s, e) => { if (s.split(e.from).length !== 2) throw new Error('mutant snippet must occur once: ' + e.from.slice(0, 60)); return s.replace(e.from, e.to); }, src); }
const MUTS = [
  ['reqPerPick', 'M2', [{ from: "if (!existing) {   // ONE Request for the movement", to: 'for (var rq = 0; rq < tasks.length; rq++) if (!existing) {   // MUTANT: a Request per pick' }, { from: 'r_request_uu: reqUU, r_requesttype_id', to: 'r_request_uu: (rq ? crypto.randomUUID() : reqUU), r_requesttype_id' }]],
  ['stockOnPhone', 'M4', [{ from: "else { var cr = await commitModel(trx.groupOps(), 'the Complete'); out.completed = true; out.gid = cr.gid; }",
    to: "else { var cr = await commitModel(trx.groupOps(), 'the Complete'); out.completed = true; out.gid = cr.gid; rep.picks.forEach(function (p) { [{ op_type: 'ENACT_MOVE', table: 'M_MovementLine', movementtype: 'M-', movementqty: p.qty, m_locator_id: p.bin }, { op_type: 'ENACT_MOVE', table: 'M_MovementLine', movementtype: 'M+', movementqty: p.qty, m_locator_id: byLine[p.line].m_locatorto_id }].forEach(function (e) { _RL.commit([e]); }); _RL.commit([{ op_type: 'SET_STATUS', table: 'M_Movement', id: mv.m_movement_id, doc_status: 'CO' }]); }); }" }]],
  ['noPost', 'M4', [{ from: "std: { actor: l.actor, clientId: l.clientId, orgId: l.orgId }, uuid:", to: "std: { actor: l.actor, clientId: l.clientId, orgId: l.orgId }, clientAccounting: 'Q', uuid:" }]],
  ['completeTwice', 'M5', [{ from: "[upUU]).length) { out.dup++;", to: "[upUU]).length && false) { out.dup++;" }, { from: "if (mv.docstatus === 'DR' && out.applied > 0) {", to: 'if (out.applied > 0) {' }]]
];

(async () => {
  let checks = 0, fail = 0, red = 0, vac = false; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    const J = judges(), R = await scenario(null, null);
    R.logs.forEach(l => S('  ' + l));
    S('§PICK_DATA lines=' + R.T.lines.length + ' order=' + R.T.order.map(l => l.from + ':' + l.qty).join(',') + ' bins=' + Object.keys(R.T.ctr).length + ' prepared=' + (R.prep && R.prep.tasks) + ' error=' + (R.prep && R.prep.error));
    if (R.T.lines.length < 3 || !R.file) { vac = true; S('§W-PICK-MISSION VACUOUS no pick lines / no mission file to judge: ' + (R.prep && R.prep.error)); }
    else for (const k of Object.keys(J)) { let v; try { v = J[k](R); } catch (e) { v = [false, 'not judged: ' + e.stack.split('\n').slice(0, 3).join(' | ')]; } ck(k, v[0], v[1]); }
    for (const [name, k, edits] of MUTS) {
      let v, invalid = false; try { const Rm = await scenario(mutate(MPsrc, edits), name); if (!Rm.file || !Rm.rep) { invalid = true; v = [false, 'INVALID mutant: it produced no mission file / report (' + (Rm.prep && Rm.prep.error) + ')']; } else v = J[k](Rm); } catch (e) { invalid = true; v = [false, 'INVALID mutant: threw ' + e.message.slice(0, 160)]; }
      if (invalid) { fail++; S('RED ' + name + ' ' + k + ' ' + v[1]); continue; }
      if (!v[0]) red++; S('RED ' + name + ' ' + k + ' ' + (!v[0] ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1]);
    }
  } catch (e) { S('§WITNESS_ERR ' + e.stack); fail++; }
  S('§W-PICK-MISSION checks=' + checks + ' fail=' + fail + ' red=' + red + '/4 verdict=' + (vac || !checks ? 'INCONCLUSIVE' : fail || red < 4 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
