// ⚠ DO NOT REMOVE — WITNESS W-CLASH-OPEN-REQUEST (2026-11-29, bim-compiler prompts/MOBILE_PERF.md WO-50 "opening a clash link makes or extends the opener's Request (switch on)").
// READ viewer/tests/witness_clash_open_request.log AFTER EVERY RUN: the exit code is not evidence. Numbers and rows only; no screenshots.
// ISSUE THIS PROVES OR DISPROVES: "a shared clash becomes tracked work without anyone typing a Request, and without the sender naming anybody". The plain clash link is opened; with the switch (WO-49) on and
//   an ERP login on the device, the person signed in is the assignee: their Site Task Request thread is created or extended with ONE Update for this clash, in THIS device's ledger; the same clash opened
//   again writes nothing; switch off / no login / a tap in one's own clash list write nothing; Reply adds to that same thread. Retires W-CLASH-REQUEST (the "To a person" share is deleted).
// PART 1 — NODE (viewer/clash_open_request.js planOpen/findThread/isDup, with viewer/clash_reply.js loaded beside it for the ONE clash-line owner; a tiny ledger applies each plan):
//   P1 no login -> nothing planned (why=no-login)          P2 login, no thread -> ONE Request (Site Task type + open status, SalesRep = the login's user, Summary 'Clash: <A> vs <B>', project, UU) + ONE Update
//      whose text = `clash: <A> vs <B> · <storey>` + '\n' + the link (expected text written HERE, not taken from the code)
//   P3 the same clash opened again -> nothing (why=dup)    P4 the same clash from a link with other cam/tgt and an old &req= -> nothing (dup)
//   P5 ANOTHER clash with the SAME disciplines and storey (so the same first line) -> the SAME Request, a second Update (the element pair decides, not the first line alone)
//   P6 the same pair written b~a -> dup                    P7 the thread is the oldest OPEN Site Task Request of THIS user: closed / another user's / another type are not taken
//   P8 no Site Task type -> nothing (why=no-site-task-type)        P9 the log line's shape
//   P10 wiring: clash_open_request.js lazy in the `reply` row after clash_reply.js, not a page tag, not phone:false; the landing calls it only behind A.clashRequestOn(); viewer/clash_request.js and its witness
//      are gone; the clash share builds no &req=; viewer/clash_snag.js is byte-for-byte as before WO-40 (git 7cbfcccd^); no ui_clashreq_* / ui_reply_notfound key left in any locale pack
// PART 2 — HEADLESS PHONE, Duplex, one browser context (one origin = one IndexedDB, as a person's phone):
//   B1 no ERP login, switch on: the landing logs why=no-login, writes nothing, no Reply      B2 login made through a REAL ERP page; switch OFF: flag=0, nothing of reply/ledger requested, no Reply, nothing written
//   B3 switch on: request=new update=1; ONE Request (assignee = the login's user, Site Task type), ONE Update = the expected text; Reply shown          B4 Reply -> one more Update on THAT thread
//      (WO-51: its last line is the GPS line; this context grants no geolocation, so `GPS: unavailable`, gps=unavailable acc_m=none)
//   B5 the same clash again, from a link with an old &req=<uuid>: lands (§CLASH_DEEPLINK), update=0-dup, nothing written       B6 a second clash's link -> the SAME Request, one more Update
//   B7 a clash tapped in one's own list (A._flyToClash on that page) -> no §CLASH_OPEN_REQUEST line, nothing written           B8 no page errors
// RED CONTROLS (each must be DETECTED, else INCONCLUSIVE): R1 the duplicate check removed -> P3 fails (a second Update for the same clash);  R3 the thread lookup removed -> P3 fails (a second Request);
//   R2 (browser) the switch check removed from the landing (served main.js mutated, switch OFF, login on) -> a Request/Update is written.
// Run: node viewer/tests/witness_clash_open_request.js            (WCO_NODE_ONLY=1 = part 1 only: verdict then says part=node)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), nodeCrypto = require('crypto'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'viewer', 'clash_open_request.js'), 'utf8'), REPLY_SRC = fs.readFileSync(path.join(ROOT, 'viewer', 'clash_reply.js'), 'utf8');
const log = []; let checks = 0, fails = 0;
function S(m) { log.push(m); console.log(m); }
function check(name, ok, detail) { checks++; if (!ok) fails++; S('§W-CLASH-OPEN-REQUEST ' + name + ' ' + (ok ? 'PASS' : 'FAIL') + (detail ? ' — ' + detail : '')); return !!ok; }
const mutate = (src, from, to) => { if (src.indexOf(from) < 0) throw new Error('red control: snippet not found: ' + from); return src.replace(from, to); };
const done = () => fs.writeFileSync(path.join(__dirname, 'witness_clash_open_request.log'), log.join('\n') + '\n');
function load(src) {   // clash_reply.js first (the clash-line owner), then the file under test, in ONE context (as the `reply` lazy row loads them)
  const g = { console: { log() {} }, crypto: nodeCrypto.webcrypto, Uint8Array };
  g.globalThis = g; vm.createContext(g);
  vm.runInContext(REPLY_SRC, g); const m = { exports: {} }; g.module = m; vm.runInContext(src, g); return m.exports;
}

// ─────────────────────────────────────────────── PART 1: node ───────────────────────────────────────────────
const SITE = { typeId: 990001, openStatusId: 990010, confidentialtype: 'C' }, USER = 101;
const LINK1 = 'https://example.com/viewer/viewer.html?db=x#clash=aaa~bbb&st=Level%202&cam=1,2,3&tgt=4,5,6&tol=25';
const C1 = { pairKey: 'aaa~bbb', pairText: 'Plumbing vs Structural', storey: 'Level 2', link: LINK1 };
const C1b = { pairKey: 'aaa~bbb', pairText: 'Plumbing vs Structural', storey: 'Level 2', link: 'https://example.com/viewer/viewer.html?db=x#clash=aaa~bbb&st=Level%202&cam=9,9,9&tgt=0,0,0&tol=25&req=11111111-2222-4333-8444-555555555555' };
const C2 = { pairKey: 'ccc~ddd', pairText: 'Plumbing vs Structural', storey: 'Level 2', link: 'https://example.com/viewer/viewer.html?db=x#clash=ccc~ddd&st=Level%202&tol=25' };
const C1r = { pairKey: 'bbb~aaa', pairText: 'Plumbing vs Structural', storey: 'Level 2', link: 'https://example.com/viewer/viewer.html?db=x#clash=bbb~aaa&st=Level%202&tol=25' };
function newLedger(reqs) { return { requests: (reqs || []).slice(), updates: [], n: 0 }; }
function openOnce(CO, L, clash, o) {   // what the viewer side does: find the thread, plan, apply
  o = o || {}; L.n++;
  const login = o.login === undefined ? { userId: USER } : o.login, site = o.site === undefined ? SITE : o.site;
  const th = site && login ? CO.findThread(L.requests, login.userId, site.typeId) : null;
  const plan = CO.planOpen({ login, clash, siteTask: site, projectId: 7, docNo: String(1000000 + L.requests.length), newUU: 'rq-' + L.n, now: '2026-11-29 10:00:0' + L.n,
    thread: th ? { id: th.id, uu: th.uu, updates: L.updates.filter(u => u.request === th.id).map(u => u.text) } : null });
  let rid = th ? th.id : null;
  if (plan.create) { rid = -(L.requests.length + 1); L.requests.push({ id: rid, uu: plan.create.r_request_uu, salesrep_id: plan.create.salesrep_id, r_requesttype_id: plan.create.r_requesttype_id, isopen: 'Y', created: plan.create.startdate, fields: plan.create }); }
  if (plan.update) L.updates.push({ request: rid, text: plan.update });
  return plan;
}
function nodeCases(CO) {
  const r = {}, d = {};
  const LINE = 'clash: Plumbing vs Structural · Level 2';
  let L = newLedger();
  const p1 = openOnce(CO, L, C1, { login: null });
  r.P1 = p1.why === 'no-login' && !p1.create && !p1.update && L.requests.length === 0 && L.updates.length === 0; d.P1 = JSON.stringify(p1);
  const p2 = openOnce(CO, L, C1), q = L.requests[0];
  r.P2 = p2.why === 'new' && L.requests.length === 1 && L.updates.length === 1 && q.fields.salesrep_id === USER && q.fields.r_requesttype_id === SITE.typeId && q.fields.r_status_id === SITE.openStatusId &&
    q.fields.summary === 'Clash: Plumbing vs Structural' && q.fields.c_project_id === 7 && q.fields.r_request_uu === 'rq-2' && L.updates[0].text === LINE + '\n' + LINK1;
  d.P2 = 'why=' + p2.why + ' requests=' + L.requests.length + ' updates=' + L.updates.length + ' text=' + JSON.stringify(L.updates[0] && L.updates[0].text);
  const p3 = openOnce(CO, L, C1);
  r.P3 = p3.why === 'dup' && !p3.create && !p3.update && L.requests.length === 1 && L.updates.length === 1; d.P3 = 'why=' + p3.why + ' requests=' + L.requests.length + ' updates=' + L.updates.length;
  const p4 = openOnce(CO, L, C1b);
  r.P4 = p4.why === 'dup' && L.requests.length === 1 && L.updates.length === 1; d.P4 = 'why=' + p4.why + ' updates=' + L.updates.length;
  const p5 = openOnce(CO, L, C2);
  r.P5 = p5.why === 'thread' && L.requests.length === 1 && L.updates.length === 2 && L.updates[1].request === q.id && L.updates[1].text === LINE + '\n' + C2.link;
  d.P5 = 'why=' + p5.why + ' requests=' + L.requests.length + ' updates=' + L.updates.length + ' (same first line ' + JSON.stringify(LINE) + ', other pair)';
  const p6 = openOnce(CO, L, C1r);
  r.P6 = p6.why === 'dup' && L.updates.length === 2; d.P6 = 'why=' + p6.why;
  L = newLedger([{ id: 51, uu: 'closed', salesrep_id: USER, r_requesttype_id: SITE.typeId, isopen: 'N', created: '2026-01-01 00:00:00' }, { id: 61, uu: 'theirs', salesrep_id: 202, r_requesttype_id: SITE.typeId, isopen: 'Y', created: '2026-01-02 00:00:00' },
    { id: 52, uu: 'othertype', salesrep_id: USER, r_requesttype_id: 12345, isopen: 'Y', created: '2026-01-03 00:00:00' }, { id: 54, uu: 'newer', salesrep_id: USER, r_requesttype_id: SITE.typeId, isopen: 'Y', created: '2026-02-01 00:00:00' },
    { id: 53, uu: 'older', salesrep_id: USER, r_requesttype_id: SITE.typeId, isopen: 'Y', created: '2026-01-05 00:00:00' }]);
  const th = CO.findThread(L.requests, USER, SITE.typeId), p7 = openOnce(CO, L, C1);
  r.P7 = th && th.uu === 'older' && p7.why === 'thread' && L.updates[0].request === 53 && CO.findThread(L.requests.slice(0, 3), USER, SITE.typeId) === null; d.P7 = 'thread=' + (th && th.uu) + ' why=' + p7.why;
  L = newLedger();
  const p8 = openOnce(CO, L, C1, { site: null });
  r.P8 = p8.why === 'no-site-task-type' && L.requests.length === 0 && L.updates.length === 0; d.P8 = 'why=' + p8.why;
  const ln = CO.line({ flag: true, user: 101, request: 'thread', update: '0-dup', why: 'dup' }), ln0 = CO.line({ flag: false, user: null, request: null, update: 0, why: 'switch-off' });
  r.P9 = ln === '§CLASH_OPEN_REQUEST flag=1 user=101 request=thread update=0-dup why=dup' && ln0 === '§CLASH_OPEN_REQUEST flag=0 user=none request=none update=0 why=switch-off'; d.P9 = ln + ' | ' + ln0;
  return { r, d };
}

(async () => {
  S('§W-CLASH-OPEN-REQUEST START ' + new Date().toISOString().slice(0, 10));
  S('\n── PART 1: node ──');
  const N = nodeCases(load(SRC));
  [['P1', 'no login -> nothing planned'], ['P2', 'login, no thread -> ONE Request (type, status, assignee = login user, summary, project, UU) + ONE Update = clash line + link'], ['P3', 'the same clash again -> nothing (dup)'],
    ['P4', 'the same clash from a link with other cam/tgt and an old &req= -> dup'], ['P5', 'another clash with the SAME first line -> the same Request, a second Update'], ['P6', 'the pair written b~a -> dup'],
    ['P7', 'the thread = the oldest open Site Task Request of this user (closed / other user / other type not taken)'], ['P8', 'no Site Task type -> nothing'], ['P9', 'the log line\'s shape']]
    .forEach(([k, what]) => check(k + ' ' + what, N.r[k] === true, N.d[k]));
  // P10 wiring
  const mods = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer', 'modules.json'), 'utf8')), M = mods.modules || mods, html = fs.readFileSync(path.join(ROOT, 'viewer', 'viewer.html'), 'utf8'), mainJs = fs.readFileSync(path.join(ROOT, 'viewer', 'main.js'), 'utf8');
  const measureJs = fs.readFileSync(path.join(ROOT, 'viewer', 'measure.js'), 'utf8'), me = M['viewer/clash_open_request.js'];
  let snagSame = null; try { snagSame = cp.execSync('git show 7cbfcccd^:viewer/clash_snag.js', { cwd: ROOT, maxBuffer: 1 << 24 }).toString() === fs.readFileSync(path.join(ROOT, 'viewer', 'clash_snag.js'), 'utf8'); } catch (e) { snagSame = 'git: ' + e.message.slice(0, 60); }
  const LOC = fs.readdirSync(path.join(ROOT, 'viewer', 'i18n')).filter(f => /^[a-z]{2}_[A-Z]{2}\.json$/.test(f)), left = [];
  LOC.forEach(f => { const t = fs.readFileSync(path.join(ROOT, 'viewer', 'i18n', f), 'utf8'); if (/"ui_clashreq_|"ui_reply_notfound"/.test(t)) left.push(f); });
  const land = mainJs.indexOf("APP.clashRequestOn && APP.clashRequestOn()) APP.lazy('reply').then(function() { return APP.clashOpenRequest(clashEntry); })"), landBlock = mainJs.indexOf('§CLASH_DEEPLINK guidA='), flyFn = measureJs.indexOf('A._flyToClash = ');
  const w = { lazy: !!me && me.load === 'lazy' && me.phone !== false, noTag: !/<script[^>]+clash_open_request\.js/.test(html), row: /reply:\s*\{\s*src:\s*\['clash_reply\.js\?v=[0-9a-f]{8}',\s*'clash_open_request\.js\?v=[0-9a-f]{8}'/.test(mainJs),
    gated: land > 0 && landBlock > 0 && land > landBlock && land - landBlock < 1200, notInFly: measureJs.indexOf('clashOpenRequest') < 0 || measureJs.indexOf('clashOpenRequest') < flyFn,
    gone: !fs.existsSync(path.join(ROOT, 'viewer', 'clash_request.js')) && !fs.existsSync(path.join(__dirname, 'witness_clash_request.js')) && !M['viewer/clash_request.js'] && !/clash_request\.js/.test(mainJs),
    noReq: !/&req=/.test(measureJs) && !/_clashReq/.test(mainJs), snagSame: snagSame === true, keys: left.length === 0 && LOC.length >= 14 };
  check('P10 wiring: lazy in the reply row after clash_reply.js, no page tag, not phone:false; the landing alone calls it, behind A.clashRequestOn(); clash_request.js + its witness gone; no &req= / _clashReq; clash_snag.js = 7cbfcccd^ byte-for-byte; no removed key in ' + LOC.length + ' locale packs',
    Object.keys(w).every(k => w[k] === true), JSON.stringify(w) + ' left=' + left.join(','));
  // red controls (node)
  S('\n── RED CONTROLS (node) ──');
  const reds = [];
  const R1 = nodeCases(load(mutate(SRC, 'if (isDup(ctx.thread.updates, c)) return', 'if (false) return'))), r1 = R1.r.P3 === false;
  S('§W-CLASH-OPEN-REQUEST RED R1 the duplicate check removed -> P3 ' + (r1 ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + R1.d.P3); reds.push(r1);
  const R3 = nodeCases(load(mutate(SRC, 'return open[0] || null;', 'return null;'))), r3 = R3.r.P3 === false;
  S('§W-CLASH-OPEN-REQUEST RED R3 the thread lookup removed -> P3 ' + (r3 ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + R3.d.P3); reds.push(r3);

  if (process.env.WCO_NODE_ONLY) {
    const ok = fails === 0 && reds.every(Boolean);
    S('§W-CLASH-OPEN-REQUEST checks=' + checks + ' fail=' + fails + ' reds=' + reds.filter(Boolean).length + '/2 detected (browser red R2 not run) population=node verdict=' + (fails ? 'FAIL' : ok ? 'PASS(part=node)' : 'INCONCLUSIVE'));
    done(); process.exit(fails || !ok ? 1 : 0);
  }

  // ─────────────────────────────────────────── PART 2: headless phone on Duplex ───────────────────────────────────────────
  const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
  const initSqlJs = require(process.env.SQLJS || (os.homedir() + '/bim-ootb/node_modules/sql.js'));
  const lib = require('./lib_request_fixture.js');
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
  let MUT = null;
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/viewer/viewer.html';
    fs.readFile(path.join(ROOT, p), (e, buf) => {
      if (e) { res.writeHead(404); res.end('404 ' + p); return; }
      let body = buf; if (MUT && p === '/viewer/' + MUT.file) body = Buffer.from(mutate(buf.toString('utf8'), MUT.from, MUT.to));
      res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body);
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  const PHONE = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, serviceWorkers: 'block',
    userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36' };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const allErrs = [];
  async function open(ctx, hash, flag) {   // flag === false: the WO-49 switch OFF (no query); otherwise ON (?clashrequest=1)
    const page = await ctx.newPage(), cons = [], reqs = [], errs = [];
    page.on('console', m => cons.push(m.text())); page.on('request', r => reqs.push(r.url())); page.on('pageerror', e => { errs.push(String(e.message).slice(0, 200)); allErrs.push(String(e.message).slice(0, 200)); }); page.on('dialog', d => d.dismiss().catch(() => {}));
    await page.goto(base + '/viewer/viewer.html?db=buildings/Duplex_extracted.db' + (flag === false ? '' : '&clashrequest=1') + hash, { waitUntil: 'domcontentloaded' });
    let ready = false;
    for (let i = 0; i < 150 && !ready; i++) { await page.waitForTimeout(1000);
      ready = await page.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length && APP.streaming === false && APP.lazy)).catch(() => false); }
    return { page, cons, reqs, errs, ready };
  }
  const waitLine = async (cons, re, ms, from) => { for (let i = 0; i < (ms || 20000) / 200; i++) { const l = cons.slice(from || 0).find(t => re.test(t)); if (l) return l; await sleep(200); } return null; };
  const landed = async (P) => { const dl = await waitLine(P.cons, /^§CLASH_DEEPLINK /, 60000); const ol = await waitLine(P.cons, /^§CLASH_OPEN_REQUEST /, 90000); await sleep(1500); return { dl, ol }; };
  const counts = (page) => page.evaluate(async () => { await APP.lazy('missionproc'); const RL = await APP.requestLedger(); await RL.who(); const n = (s) => RL.rows(s, [])[0].n;
    return { req: n('SELECT COUNT(*) AS n FROM r_request'), upd: n('SELECT COUNT(*) AS n FROM r_requestupdate') }; });
  const thread = (page, uu) => page.evaluate(async (uu) => { const RL = await APP.requestLedger(); await RL.who(); const r = RL.rows('SELECT r.r_request_id AS id, r.salesrep_id, r.summary, t.name AS type FROM r_request r JOIN r_requesttype t ON t.r_requesttype_id = r.r_requesttype_id WHERE r.r_request_uu = ?', [uu])[0] || null;
    return { r, ups: r ? RL.rows('SELECT result FROM r_requestupdate WHERE r_request_id = ? ORDER BY ABS(r_requestupdate_id)', [r.id]).map(x => x.result) : [], siteTaskOfUser: r ? RL.rows('SELECT COUNT(*) AS n FROM r_request WHERE r_requesttype_id = (SELECT r_requesttype_id FROM r_request WHERE r_request_uu = ?) AND salesrep_id = ?', [uu, r.salesrep_id])[0].n : 0 }; }, uu);
  const replyShown = (page) => page.evaluate(() => { const b = document.getElementById('clash-reply-btn'); return !!b && b.offsetWidth > 0 && getComputedStyle(b).display !== 'none'; });

  // the elements and the expected texts, read HERE from the model file the page loads
  const PAGEDB = [path.join(ROOT, 'viewer', 'buildings', 'Duplex_extracted.db'), path.join(ROOT, 'buildings', 'Duplex_extracted.db')].filter(f => fs.existsSync(f))[0];
  const SQLJ = await initSqlJs(), ddb = new SQLJ.Database(fs.readFileSync(PAGEDB));
  S('§W-CLASH-OPEN-REQUEST MODEL ' + path.relative(ROOT, PAGEDB) + ' sha256=' + nodeCrypto.createHash('sha256').update(fs.readFileSync(PAGEDB)).digest('hex').slice(0, 16));
  const els = (cls) => ddb.exec("SELECT m.guid, m.storey, m.discipline FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = '" + cls + "' ORDER BY m.guid LIMIT 3")[0].values;
  const doors = els('IfcFlowSegment'), walls = els('IfcWallStandardCase');   // a pipe/duct segment against a wall: three positioned pairs (Duplex has one IfcDoor/IfcWall each)
  if (doors.length < 3 || walls.length < 3) throw new Error('the model has fewer than 3 positioned pairs: VACUOUS');
  const mk = (a, b) => { const st = a[1] || '', pair = a[0] + '~' + b[0], rest = 'st=' + encodeURIComponent(st) + '&tol=25';
    return { hash: '#clash=' + pair + '&' + rest, pair, line: 'clash: ' + (a[2] || '?') + ' vs ' + (b[2] || '?') + (st ? ' · ' + st : ''), summary: 'Clash: ' + (a[2] || '?') + ' vs ' + (b[2] || '?'),
      link: base + '/viewer/viewer.html?db=' + encodeURIComponent('buildings/Duplex_extracted.db') + '#clash=' + pair + '&' + rest }; };
  const K1 = mk(doors[0], walls[0]), K2 = mk(doors[1], walls[1]), K3 = mk(doors[2], walls[2]);
  S('§W-CLASH-OPEN-REQUEST EXPECT first Update = ' + JSON.stringify(K1.line + '\n' + K1.link));
  const ctx = await browser.newContext(PHONE);
  let pop = false;

  // B1 no ERP login, switch on
  const P1 = await open(ctx, K1.hash);
  if (!P1.ready) { S('§W-CLASH-OPEN-REQUEST ABORT model never ready ' + P1.errs.join(' | ')); done(); await browser.close(); server.close(); process.exit(1); }
  const b1 = await landed(P1), c0 = await counts(P1.page), rs1 = await replyShown(P1.page);
  check('B1 no ERP login (switch on): the landing reaches its clash and logs user=none request=none update=0 why=no-login; no Reply; ledger ' + JSON.stringify(c0) + ' (no Request written)',
    !!b1.dl && b1.ol === '§CLASH_OPEN_REQUEST flag=1 user=none request=none update=0 why=no-login' && !rs1, JSON.stringify(b1));
  await P1.page.close();
  // the ERP login, made by a real ERP page
  await lib.createViaErp(ctx, base, []);
  // B2 switch OFF
  const P2 = await open(ctx, K1.hash, false);
  const b2 = await landed(P2), touched = P2.reqs.filter(u => /\/(clash_reply|clash_open_request|ad_attachment|request_ledger|ledger_core)\.js/.test(u)), lazyReply = P2.cons.filter(t => /^§LAZY name=reply /.test(t)), rs2 = await replyShown(P2.page);
  const c2 = await counts(P2.page);
  check('B2 login on, switch OFF: flag=0 why=switch-off, the clash is reached, none of the reply row / ledger files requested before we read the counts, no Reply, nothing written (' + JSON.stringify(c0) + ' -> ' + JSON.stringify(c2) + ')',
    !!b2.dl && b2.ol === '§CLASH_OPEN_REQUEST flag=0 user=none request=none update=0 why=switch-off' && touched.length === 0 && lazyReply.length === 0 && !rs2 && JSON.stringify(c0) === JSON.stringify(c2), JSON.stringify({ b2, touched, lazyReply: lazyReply.length }));
  await P2.page.close();
  // B3 switch on, login: a new thread
  const P3 = await open(ctx, K1.hash);
  const b3 = await landed(P3), lg = P3.cons.find(t => /^§REQLEDGER_LOGIN user=/.test(t)) || '', actor = (lg.match(/user=(-?\d+)/) || [])[1];
  const T = await P3.page.evaluate(() => APP._clashThread || null), th3 = T ? await thread(P3.page, T.uu) : null, c3 = await counts(P3.page), rs3 = await replyShown(P3.page);
  pop = !!b3.dl && !!actor;
  check('B3 switch on + login: §CLASH_OPEN_REQUEST flag=1 user=' + actor + ' request=new update=1 why=new; ONE Site Task Request assigned to the login\'s user (summary ' + JSON.stringify(K1.summary) + '), ONE Update = the expected text; Reply shown; ledger +1 Request +1 Update',
    b3.ol === '§CLASH_OPEN_REQUEST flag=1 user=' + actor + ' request=new update=1 why=new' && !!th3 && !!th3.r && String(th3.r.salesrep_id) === String(actor) && th3.r.type === 'Site Task' && th3.r.summary === K1.summary && th3.siteTaskOfUser === 1 &&
      th3.ups.length === 1 && th3.ups[0] === K1.line + '\n' + K1.link && rs3 && c3.req === c0.req + 1 && c3.upd === c0.upd + 1, JSON.stringify({ ol: b3.ol, th3, c3 }));
  // B4 Reply on this view -> the same thread
  await P3.page.evaluate(() => document.getElementById('clash-reply-btn').click());
  await waitLine(P3.cons, /^§CLASH_REPLY_READY/, 30000); await sleep(600);
  const k4 = P3.cons.length, NOTE = 'B4 checked on site, pipe to move 200 mm';
  await P3.page.evaluate((t) => { document.getElementById('clash-reply-note').value = t; document.getElementById('clash-reply-send').click(); }, NOTE);
  const l4 = await waitLine(P3.cons, /^§CLASH_REPLY(_REFUSED)? /, 60000, k4); await sleep(500);
  const th4 = T ? await thread(P3.page, T.uu) : null;
  check('B4 Reply -> one more Update on THAT thread (text = the clash line + the note + (WO-51) `GPS: unavailable`, this context grants no position), still one Request', /^§CLASH_REPLY request=/.test(l4 || '') && T && (l4 || '').indexOf('request=' + T.uu.slice(0, 8)) > 0 && th4 && th4.ups.length === 2 && th4.ups[1] === K1.line + '\n' + NOTE + '\nGPS: unavailable' && / gps=unavailable acc_m=none /.test(l4 || '') && th4.siteTaskOfUser === 1,
    (l4 || 'no line') + ' ' + JSON.stringify(th4 && th4.ups));
  const errs3 = P3.errs.slice(); await P3.page.close();
  // B5 the same clash again, the link carrying an old &req=
  const P5 = await open(ctx, K1.hash + '&cam=1.00,2.00,3.00&tgt=0.00,0.00,0.00&req=' + nodeCrypto.randomUUID());
  const b5 = await landed(P5), c5a = await counts(P5.page), th5 = T ? await thread(P5.page, T.uu) : null, rs5 = await replyShown(P5.page);
  check('B5 the same clash again (other cam/tgt, an old &req=): it lands (§CLASH_DEEPLINK), request=thread update=0-dup why=dup, nothing written, Reply shown (the thread is found)',
    !!b5.dl && b5.ol === '§CLASH_OPEN_REQUEST flag=1 user=' + actor + ' request=thread update=0-dup why=dup' && th5 && th5.ups.length === 2 && c5a.req === c3.req && c5a.upd === c3.upd + 1 && rs5, JSON.stringify({ ol: b5.ol, c5a, ups: th5 && th5.ups.length }));
  await P5.page.close();
  // B6 a second clash -> the same Request, one more Update;  B7 a tap in one's own clash list on that page writes nothing
  const P6 = await open(ctx, K2.hash);
  const b6 = await landed(P6), th6 = T ? await thread(P6.page, T.uu) : null, c6 = await counts(P6.page);
  check('B6 a second clash\'s link -> request=thread update=1, the SAME Request (one Site Task Request for this user), its third Update = the second clash\'s line + link',
    b6.ol === '§CLASH_OPEN_REQUEST flag=1 user=' + actor + ' request=thread update=1 why=thread' && th6 && th6.siteTaskOfUser === 1 && th6.ups.length === 3 && th6.ups[2] === K2.line + '\n' + K2.link && c6.req === c3.req, JSON.stringify({ ol: b6.ol, ups: th6 && th6.ups.length, c6 }));
  const k7 = P6.cons.length;
  await P6.page.evaluate((g) => { const m = APP.dbQuery('SELECT guid, ifc_class, discipline, element_name FROM elements_meta WHERE guid IN (?, ?)', [g[0], g[1]]), f = (x) => m.find(r => r[0] === x) || [x, '?', '?', '?'];
    const a = f(g[0]), b = f(g[1]); APP._currentClashes = [[a[0], b[0], a[1], b[1], a[2], b[2], a[3], b[3], 0]]; APP._flyToClash(0); }, K3.pair.split('~'));
  await sleep(5000);
  const c7 = await counts(P6.page), l7 = P6.cons.slice(k7).filter(t => /^§CLASH_OPEN_REQUEST /.test(t)), fly7 = P6.cons.slice(k7).filter(t => /^§CLASH_DETAIL /.test(t));
  check('B7 a clash tapped in one\'s own list (A._flyToClash of a third pair): the view moves (§CLASH_DETAIL), no §CLASH_OPEN_REQUEST line, nothing written', fly7.length >= 1 && l7.length === 0 && JSON.stringify(c7) === JSON.stringify(c6), JSON.stringify({ fly7: fly7.length, l7, c6, c7 }));
  await P6.page.close();
  check('B8 no page errors over the run', allErrs.length === 0, JSON.stringify(allErrs.slice(0, 5)) + (errs3.length ? ' (B3/B4 page: ' + errs3.length + ')' : ''));
  await ctx.close();

  // R2 (browser): the switch check removed from the landing, switch OFF, login on -> a write
  MUT = { file: 'main.js', from: "if (APP.clashRequestOn && APP.clashRequestOn()) APP.lazy('reply')", to: "if (true) APP.lazy('reply')" };
  const ctxR = await browser.newContext(PHONE);
  await lib.createViaErp(ctxR, base, []);
  const PR = await open(ctxR, K3.hash, false), bR = await landed(PR);
  const r2 = !!bR.ol && /^§CLASH_OPEN_REQUEST flag=0 user=-?\d+ request=new update=1 why=new$/.test(bR.ol);
  S('§W-CLASH-OPEN-REQUEST RED R2 (browser) the switch check removed from the landing (switch OFF) -> ' + (r2 ? 'a Request + Update are WRITTEN (detected)' : 'nothing written (control not detected)') + ' — ' + bR.ol);
  reds.push(r2); MUT = null; await ctxR.close();
  await browser.close(); server.close();

  const allReds = reds.length === 3 && reds.every(Boolean);
  const verdict = fails ? 'FAIL' : (!allReds || !pop ? 'INCONCLUSIVE' : 'PASS');
  S('§W-CLASH-OPEN-REQUEST checks=' + checks + ' fail=' + fails + ' reds=' + reds.filter(Boolean).length + '/3 ' + (allReds ? 'detected' : 'NOT ALL DETECTED') + ' population=' + (pop ? 'ok' : 'VACUOUS') + ' verdict=' + verdict + '(part=all)');
  done(); process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { S('§W-CLASH-OPEN-REQUEST FATAL ' + (e && e.stack || e)); done(); process.exit(1); });
