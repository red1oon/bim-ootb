// ⚠ DO NOT REMOVE — PROBE P-PICK-MISSION-SMOKE (prompts/NLP_GUIDED_CATEGORIES.md "PICK AS A MISSION"). READ THE LOG (stdout, §PM lines) after every run; the exit code is not evidence.
// NOT A WITNESS: it has no mutants. The verdict lives in viewer/tests/witness_pick_mission.js (W-PICK-MISSION, node). THIS runs the same loop once on the REAL pages to prove the wiring W-PICK-MISSION cannot see:
//   the `pickmodel` lazy row loads the ERP model chain in a browser, the REAL signed ledger (viewer/request_ledger.js -> erp/ledger_core.js, IndexedDB) takes the draft / Request / report groups, the phone's walk
//   (WHWalk.openMission over the mission file) walks and queues ONE pick-report, HQ applies it, and a fresh read of the ledger shows the Move Completed + the Request Reported.
// Real viewer page (warehouse_gardenworld.db) + a real ERP page for the ERP login on ONE origin and ONE browser context (= one IndexedDB), headless Chromium, SOFTWARE rendering, never headed, one browser.
// Run: node viewer/tests/probe_pick_mission_page.js   (a few minutes)   Checks: P1 chain loads · P2 draft+prepare through the real ledger · P3 the phone walk reports (no ledger op written on the phone side) · P4 apply: CO + exact stock + Reported · P5 apply again: nothing changes
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.sql': 'text/plain', '.bin': 'application/octet-stream' };
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p === '/' ? '/viewer/viewer.html' : p), (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(buf); }); });
const S = m => console.log(m), sleep = ms => new Promise(r => setTimeout(r, ms));
const checks = []; const check = (n, ok, why) => { checks.push([n, !!ok]); S('§PM-CHECK ' + n + ' ' + (ok ? 'PASS' : 'FAIL') + (why ? ' - ' + why : '')); return !!ok; };
const LAUNCH = { args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--disable-gpu-compositing'] };

(async () => {
  const srv = await new Promise(r => server.listen(0, '127.0.0.1', () => r(server))), base = 'http://127.0.0.1:' + srv.address().port;
  const browser = await chromium.launch(LAUNCH), ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  let verdict = 'FAIL';
  try {
    // the ERP login on this device (the row the ERP page writes at login: the device login the ledger reads)
    const E = await ctx.newPage(); E.on('dialog', d => d.dismiss().catch(() => {}));
    await E.goto(base + '/erp/idempiere.html?login=GardenAdmin&window=232', { waitUntil: 'load' });
    await E.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 90000 }); await sleep(1500);
    const login = await E.evaluate(() => window.__crud.deviceLogin()); S('§PM erp login ' + JSON.stringify(login)); await E.close();
    const page = await ctx.newPage(), cons = []; page.on('console', m => cons.push(m.text())); page.on('pageerror', e => cons.push('PAGEERR ' + e.message)); page.on('dialog', d => d.dismiss().catch(() => {}));
    await page.goto(base + '/viewer/viewer.html?db=../buildings/warehouse_gardenworld.db', { waitUntil: 'domcontentloaded' });
    let ready = false; for (let i = 0; i < 120 && !ready; i++) { await sleep(1000); ready = await page.evaluate(() => !!(window.APP && APP.db && APP.dbQuery && APP._SQL && window.ProjOrderState && APP.lazy && window.WHWalk && window.WHRoute)).catch(() => false); }
    S('§PM viewer ready=' + ready); if (!ready) { S('§PM readiness terms ' + JSON.stringify(await page.evaluate(() => ({ APP: !!window.APP, db: !!(window.APP && APP.db), dbQuery: !!(window.APP && APP.dbQuery), streaming: window.APP && APP.streaming, SQL: !!(window.APP && APP._SQL), PS: !!window.ProjOrderState, lazy: !!(window.APP && APP.lazy), WH: !!window.WHWalk, R: !!window.WHRoute })))); cons.slice(-15).forEach(t => S('  ' + t.slice(0, 200))); throw new Error('viewer not ready'); }
    // P1 the chain
    const p1 = await page.evaluate(async () => { try { await APP.lazy('missionproc'); await APP.lazy('pickmodel'); return { ok: !!(window.ModelLayer && window.ModelMovement && APP.preparePickMission && APP.applyPickReport), err: null }; } catch (e) { return { ok: false, err: e.message }; } });
    check('P1', p1.ok, 'lazy rows missionproc + pickmodel ' + JSON.stringify(p1));
    if (!p1.ok) throw new Error('chain did not load: ' + p1.err);
    // P2 HQ: draft + Request + file through the REAL ledger
    const n0 = cons.length;
    const hq = await page.evaluate(async () => {
      const RL = await APP.requestLedger(); await RL.who();
      const before = { mv: RL.rows('SELECT COUNT(*) n FROM m_movement')[0].n, rq: RL.rows('SELECT COUNT(*) n FROM r_request')[0].n, line: RL.rows('SELECT COUNT(*) n FROM m_movementline')[0].n };
      const r = await APP.preparePickMission({});
      const mv = r.movement ? RL.rows('SELECT * FROM m_movement WHERE m_movement_id=?', [r.movement.id])[0] : null;
      const lines = r.movement ? RL.rows('SELECT line, m_product_id p, m_locator_id l, m_locatorto_id t, movementqty q FROM m_movementline WHERE m_movement_id=? ORDER BY line', [r.movement.id]) : [];
      const rq = RL.rows('SELECT r_request_id id, r_request_uu uu, ad_table_id t, record_id rec, r_status_id st FROM r_request WHERE r_requesttype_id=990002');
      window.__mission = r.mission;
      return { error: r.error || null, tasks: r.tasks, drafted: r.drafted, created: r.created, mv: mv && { id: mv.m_movement_id, doc: mv.documentno, st: mv.docstatus }, lines, rq, before, after: { mv: RL.rows('SELECT COUNT(*) n FROM m_movement')[0].n, rq: RL.rows('SELECT COUNT(*) n FROM r_request')[0].n } };
    });
    S('§PM hq ' + JSON.stringify(hq)); cons.slice(n0).filter(t => /^§(PICK_|REQLEDGER_COMMIT)/.test(t)).forEach(t => S('  ' + t.slice(0, 220)));
    const rowLine = cons.filter(t => /^§PICK_MODEL_ROW/.test(t))[0] || '', rowBytes = Number((/ bytes=(\d+)/.exec(rowLine) || [0, 0])[1]);
    check('P2', rowBytes > 100000 && !hq.error && hq.mv && hq.mv.st === 'DR' && hq.lines.length === 3 && hq.after.mv === hq.before.mv + 1 && hq.rq.length === 1 && hq.rq[0].t === 323 && hq.rq[0].rec === hq.mv.id && hq.tasks === 3,
      'row bytes=' + rowBytes + ' · movement ' + (hq.mv && hq.mv.doc) + ' ' + (hq.mv && hq.mv.st) + ' lines=' + hq.lines.length + ' requests=' + hq.rq.length + ' link=' + (hq.rq[0] && hq.rq[0].t + '/' + hq.rq[0].rec) + ' tasks=' + hq.tasks + ' err=' + hq.error);
    // P3 the phone's walk over the file: bin, qty (the last short), queue ONE report; count ledger rows before/after (the phone writes none)
    const ph = await page.evaluate(async () => {
      await APP.lazy('tasks'); const RL = await APP.requestLedger(), len0 = RL.rows('SELECT COUNT(*) n FROM kernel_ops')[0] ? 0 : 0; void len0;
      const ops0 = await new Promise(r => { const q = indexedDB.open('glassbowl_kernel_ops', 2); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }).then(async idb => idb ? (await window.KernelOps.readAllOpsRecords(idb, 'ops')).length : -1);
      let rep = null; APP.queueHqFiles = async files => { rep = JSON.parse(await files[0].text()); return { id: 'q1' }; };
      const M = await APP.loadMission(window.__mission); const WH = window.WHWalk, S = WH._state;
      const opened = { id: M && M.id, kind: M && M.kind, open: WH.isOpen(), steps: S.steps.length, kindDoc: S.doc && S.doc.kind, order: S.steps.map(s => s.m_locator_id) };
      for (let i = 0; i < opened.steps; i++) { const s = S.steps[S.idx]; WH.scanInput(String(s.m_locator_id), 'voice-check'); WH.setQty(i === 2 ? Number(s.line.qty) - 2 : Number(s.line.qty)); await WH.confirmQty(); }
      for (let i = 0; i < 40 && !(S.doc && S.doc.reported); i++) await new Promise(r => setTimeout(r, 100));
      const ops1 = await new Promise(r => { const q = indexedDB.open('glassbowl_kernel_ops', 2); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }).then(async idb => idb ? (await window.KernelOps.readAllOpsRecords(idb, 'ops')).length : -1);
      window.__rep = rep; return { opened, reported: !!(S.doc && S.doc.reported), rep, ledgerDelta: ops1 - ops0, docStatus: S.doc && S.doc.docStatus };
    });
    S('§PM phone ' + JSON.stringify({ opened: ph.opened, reported: ph.reported, picks: ph.rep && ph.rep.picks.map(p => p.qty), ledgerDelta: ph.ledgerDelta }));
    check('P3', ph.opened.open && ph.opened.steps === 3 && ph.opened.kindDoc === 'pick-mission' && ph.reported && ph.rep && ph.rep.kind === 'pick-report' && ph.rep.picks.length === 3 && ph.rep.picks.map(p => p.qty).join() === [4, 4, 2].join() && ph.ledgerDelta === 0 && ph.docStatus === 'DR',
      'walk open=' + ph.opened.open + ' steps=' + ph.opened.steps + ' report=' + (ph.rep && ph.rep.kind) + ' qty=' + (ph.rep && ph.rep.picks.map(p => p.qty)) + ' ledger ops written by the walk=' + ph.ledgerDelta + ' (the move is still ' + ph.docStatus + ' on the phone)');
    // P4 HQ applies the report; P5 again
    const ap = await page.evaluate(async () => {
      const RL = await APP.requestLedger(), snap = () => ({ oh: RL.rows('SELECT m_locator_id l, m_product_id p, SUM(qtyonhand) q FROM m_storageonhand GROUP BY 1,2').reduce((m, r) => (m[r.l + ':' + r.p] = r.q, m), {}), upd: RL.rows('SELECT COUNT(*) n FROM r_requestupdate')[0].n, trx: RL.rows('SELECT COUNT(*) n FROM m_transaction')[0].n });
      const s0 = snap(), a1 = await APP.applyPickReport(window.__rep, { kid: 'K1' }), s1 = snap(), a2 = await APP.applyPickReport(window.__rep, { kid: 'K1' }), s2 = snap();
      const mvId = window.__mission.mission.movement.id, mv = RL.rows('SELECT docstatus, posted FROM m_movement WHERE m_movement_id=?', [mvId])[0], fa = RL.rows('SELECT COALESCE(SUM(amtacctdr),0) d, COALESCE(SUM(amtacctcr),0) c, COUNT(*) n FROM fact_acct WHERE ad_table_id=323 AND record_id=?', [mvId])[0], rq = RL.rows('SELECT s.name n FROM r_request r JOIN r_status s ON s.r_status_id=r.r_status_id WHERE r.r_request_uu=?', [window.__mission.mission.request])[0];
      const ups = RL.rows('SELECT result FROM r_requestupdate WHERE r_request_id=(SELECT r_request_id FROM r_request WHERE r_request_uu=?) ORDER BY r_requestupdate_id', [window.__mission.mission.request]).map(r => r.result);
      const lines = RL.rows('SELECT line, movementqty q FROM m_movementline WHERE m_movement_id=? ORDER BY line', [mvId]);
      return { a1: { ok: a1.ok, completed: a1.completed, applied: a1.applied, status: a1.status, refused: a1.refused, cr: a1.complete_refused }, a2: { applied: a2.applied, dup: a2.dup, completed: a2.completed }, s0, s1, s2, mv: mv && mv.docstatus, posted: mv && mv.posted, facts: fa, rq: rq && rq.n, ups, lines };
    });
    S('§PM apply ' + JSON.stringify({ a1: ap.a1, a2: ap.a2, mv: ap.mv, posted: ap.posted, facts: ap.facts, rq: ap.rq, ups: ap.ups, lines: ap.lines }));
    const keys = Object.keys(ap.s1.oh), moved = keys.filter(k => ap.s1.oh[k] !== ap.s0.oh[k]).map(k => k + '=' + (ap.s1.oh[k] - (ap.s0.oh[k] || 0)));
    check('P4', ap.a1.ok && ap.a1.completed && ap.mv === 'CO' && ap.rq === 'Reported' && ap.ups.length === 3 && ap.lines.map(l => l.q).join() === [4, 4, 2].join() && moved.sort().join() === ['101:123=-4', '101:127=-4', '102:123=-2', '50000:123=6', '50000:127=4'].sort().join() && ap.posted === 'Y' && ap.facts.n === 16 && Math.abs(ap.facts.d - ap.facts.c) < 1e-6 && Math.abs(ap.facts.d - 972.37) < 1e-6,
      'applied=' + ap.a1.applied + ' completed=' + ap.a1.completed + ' move ' + ap.mv + ' request ' + ap.rq + ' updates=' + ap.ups.length + ' stock moved ' + moved.join(' ') + ' · posted=' + ap.posted + ' facts=' + ap.facts.n + ' DR=' + ap.facts.d + ' CR=' + ap.facts.c + ' (the node W-PICK-MISSION reference through the ERP path: 16 facts, DR=CR=972.37)' + (ap.a1.refused || ap.a1.cr ? ' refused=' + (ap.a1.refused || ap.a1.cr) : ''));
    check('P5', ap.a2.applied === 0 && ap.a2.dup === 3 && JSON.stringify(ap.s1) === JSON.stringify(ap.s2), 'second apply applied=' + ap.a2.applied + ' dup=' + ap.a2.dup + ' stock/updates/transactions unchanged=' + (JSON.stringify(ap.s1) === JSON.stringify(ap.s2)));
    const bad = cons.filter(t => /PAGEERR|§LOAD_FAIL|§PICK_REPORT_REFUSED|§MODEL-ERR/.test(t)); S('§PM page errors ' + bad.length + (bad.length ? ' ' + JSON.stringify(bad.slice(0, 4)) : ''));
    verdict = checks.length === 5 && checks.every(c => c[1]) ? 'PASS' : 'FAIL';
  } catch (e) { S('§PM ERR ' + e.stack.split('\n').slice(0, 4).join(' | ')); }
  await browser.close(); srv.close();
  S('§P-PICK-MISSION-SMOKE checks=' + checks.length + ' fail=' + checks.filter(c => !c[1]).length + ' (no mutants: smoke only) verdict=' + verdict);
  process.exit(0);
})();
