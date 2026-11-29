// ⚠ DO NOT REMOVE — WITNESS W-CLASH-REQUEST (2026-11-29, bim-compiler prompts/MOBILE_PERF.md WO-40 "sharing a clash also opens the Request thread", with its "Amended 2026-11-29 (b)" paragraph).
// READ viewer/tests/witness_clash_request.log AFTER EVERY RUN: the exit code is not evidence. Numbers and rows only; no screenshots.
// ISSUE THIS PROVES OR DISPROVES: the admin shares a clash link and nothing records WHO it was given to. viewer/clash_request.js must (a) read ONE recipient (an email or a phone number) as the assignee,
//   (b) create or extend the Request thread of that assignee in the ERP's signed ledger on this device (never a second Request for the same assignee, never a second store), (c) send the share ADDRESSED
//   (mailto: / wa.me/), (d) put &req=<r_request_uu> on the link ONLY when a Request was written, (e) with no ERP login still share and write nothing, (f) load on demand, nothing at boot.
// PART 1 — NODE, the pure decision (planShare / parseRecipient / shareUrl); a small in-memory ledger applies each plan so a second share sees the first one's rows:
//   N1  recipient parsing: emails and phone numbers (country code required) accepted; nine invalid forms refused (reason named)
//   N2  first share to a new address: user created with ONLY what was typed (name = the address, email stored) + the dictionary defaults, ONE Request (Site Task type, default open status, assigned to that user,
//       project id carried when the model has one), ONE Update; the link carries &req=<that Request's UU>, the Update text holds the same link
//   N3  second share to the same address (typed in another case): the SAME user, the SAME Request, a second Update, no second user, no second Request, the same req on the link
//   N4  a different address -> a second user and a second Request thread (a different UU)
//   N5  a phone typed another way (+ vs 00, spaces, dashes) -> the same assignee (compared on its digits)
//   N6  an invalid recipient is refused: nothing planned, nothing written, no URL
//   N7  no ERP login: the share goes out addressed, nothing is written (no user, no Request, no Update), the link has NO req, the log line says refused=no-login
//   N8  a closed thread of the assignee is not extended (a new Request); another person's open thread is not taken
//   N9  no Site Task Request Type in the store: nothing written, said so (refused=no-site-task-type)
//   N10 the addressed URL: mailto:<address>?subject=&body= ; https://wa.me/<digits>?text= ; the link inside it carries req only when a Request exists
//   N11 the log lines carry a masked assignee, never the full address or number
// PART 2 — HEADLESS, one desktop browser context (ONE origin = one IndexedDB, as a person's browser), Duplex, the REAL path: a fixture user + the ERP login made through a real ERP page
//   (viewer/tests/lib_request_fixture.js createViaErp), then the clash list, a LONG-PRESS on a row (snag preview), the "To a person" button, the sheet, a typed recipient:
//   H1  boot: no clash_request.js request before the button is pressed; exactly one after; the button is on the snag preview of a clash, hidden on a phone profile
//   H2  an invalid recipient typed in the sheet: the message shows, no §CLASH_REQUEST write line, the ledger's user/request counts unchanged
//   H3  a new address typed in the sheet: §CLASH_REQUEST user=new request=new update=1; read back through RL.rows: the user (email stored), the Request (Site Task type, assigned, summary = the clash,
//       DocumentNo, no History row), ONE Update whose text holds the clash numbers and the link with &req=<uu>; the Send link is mailto: with that link inside
//   H4  second share to the same address (another case): user=found request=thread update=1; still ONE Request, TWO Updates, History rows still 0, the same req
//   H5  another address: a second thread (second Request, different UU)
//   H6  the fixture user (phone only, made in the ERP): a share to that number: user=found, a new Request assigned to the fixture user's id; the URL is https://wa.me/<digits>
//   H7  a fresh ERP page shows the thread: the Request, its two Updates, its assignee
//   H8  a browser with NO ERP login: shareClashToPerson refuses to write (refused=no-login), returns an addressed URL whose link has no req, and the ledger's row counts are unchanged
// RED CONTROLS (each must be DETECTED, else the verdict is INCONCLUSIVE): R1 thread lookup removed -> N3 fails (a second Request appears); R2 the recipient not stored -> N3 fails (no assignee found);
//   R3 the link carries req although nothing was written -> N7 fails; R4 a number without country code accepted -> N1 fails
// WO-49 (default OFF): the whole feature sits behind ONE switch, A.clashRequestOn() (viewer/config.js; localStorage bim_clash_request=1, or the page QUERY clashrequest=1; never the hash). Every case above runs with it ON
//   (the viewer is opened with ?clashrequest=1). Added, with the switch OFF (a page opened with neither):
//   O1  the boot line §CLASH_REQUEST_FLAG on=0 source=default; a clash snag preview opens (population) and has NO "To a person" control; the switch ON page logs on=1 source=query
//   O2  a direct call to A.shareClashToPerson / A.openClashRecipient returns refused:'off', opens no sheet, writes no user / Request / Update (counts before = after), logs §CLASH_REQUEST refused=off and no §CLASH_SHARE;
//       the link the clash view builds has no req
//   O3  the switch is read live from storage (set -> on, removed -> off) and a hash clashrequest=1 does NOT switch it on (a shared link cannot)
//   RED R5 the gate removed from clash_snag.js (served mutated) -> the control appears on an OFF page (detected);  R6 the gate removed from shareClashToPerson -> a Request is written on an OFF page (detected)
// Run: node viewer/tests/witness_clash_request.js [--node-only]      (the headless part takes about 4 minutes)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'viewer', 'clash_request.js'), 'utf8');
const NODE_ONLY = process.argv.includes('--node-only');
const log = []; let checks = 0, fails = 0;
function S(m) { log.push(m); console.log(m); }
function check(name, ok, detail) { checks++; if (!ok) fails++; S('§W-CLASH-REQUEST ' + name + ' ' + (ok ? 'PASS' : 'FAIL') + (detail ? ' — ' + detail : '')); return !!ok; }
const load = (src) => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console: { log() {} } }); return m.exports; };
const mutate = (src, from, to) => { if (src.indexOf(from) < 0) throw new Error('red control: snippet not found: ' + from); return src.replace(from, to); };

// ───────────────────────────────────────────────── PART 1: node ─────────────────────────────────────────────────
const CLASH = { discA: 'Architectural', discB: 'Structural', nameA: 'Wall 1', nameB: 'Beam 2', storey: 'Level 2', overlap_mm: 45, severity: 'Medium', tol_mm: 25 };
const LINK = 'https://example.com/viewer/viewer.html?db=x#clash=aaa~bbb&st=Level%202&tol=25';
const linkFor = (uu) => LINK + (uu ? '&req=' + encodeURIComponent(uu) : '');
const SITE = { typeId: 990001, openStatusId: 990010, confidentialtype: 'C' };
const LOGIN = { actor: 101, clientId: 11, orgId: 0 };
const DEFAULTS = { islocked: 'N', notificationtype: 'X', failedlogincount: 0 };

// a tiny ledger for the pure plans: apply what a plan says to write, so a second share sees the first one's rows (the REAL executor is judged in part 2)
function newLedger(seedUsers, seedRequests) { return { users: (seedUsers || []).slice(), requests: (seedRequests || []).slice(), updates: [], n: 0 }; }
function share(CR, L, recipient, o) {
  o = o || {}; L.n++;
  const plan = CR.planShare({ recipient, login: o.login === undefined ? LOGIN : o.login, users: L.users, requests: L.requests, site: o.site === undefined ? SITE : o.site, projectId: o.projectId === undefined ? 7 : o.projectId,
    docNo: String(1000000 + L.requests.length), userDefaults: DEFAULTS, clash: CLASH, linkFor, newUU: { request: 'rq-' + L.n, user: 'us-' + L.n }, now: '2026-11-29 10:00:00' });
  if (!plan.ok || !plan.write) return { plan, wrote: { user: false, request: false, update: false } };
  const wrote = { user: false, request: false, update: false }; let uid, rid;
  if (plan.user.mode === 'create') { uid = -(L.users.length + 1); L.users.push(Object.assign({ id: uid }, plan.user.fields)); wrote.user = true; } else uid = plan.user.id;
  if (plan.thread.mode === 'new') { rid = -(L.requests.length + 1); L.requests.push(Object.assign({ id: rid, uu: plan.thread.uu, salesrep_id: uid, isopen: 'Y', created: '2026-11-29 10:00:0' + L.n, r_requesttype_id: plan.thread.fields.r_requesttype_id }, { fields: plan.thread.fields })); wrote.request = true; }
  else rid = plan.thread.id;
  L.updates.push({ request: rid, text: plan.updateText }); wrote.update = true;
  return { plan, wrote, uid, rid };
}
function nodeCases(CR) {
  const r = {}, d = {};
  // N1
  const good = [['Crew@Example.com', 'email', 'crew@example.com'], ['+1 555 0100 123', 'phone', '15550100123'], ['0015550100123', 'phone', '15550100123'], ['+1 (555) 010-0123', 'phone', '15550100123']];
  const bad = ['', 'crew', 'crew@', 'a@b', 'a b@example.com', '0123456789', '+12', '+1234567890123456', 'abc123', 'x@y@example.com'];
  const gOk = good.every(([t, k, key]) => { const p = CR.parseRecipient(t); return p.ok && p.kind === k && p.key === key; });
  const bOk = bad.every(t => CR.parseRecipient(t).ok === false);
  r.N1 = gOk && bOk; d.N1 = 'valid ' + good.length + ' accepted=' + gOk + ' · invalid ' + bad.length + ' refused=' + bOk + (bOk ? '' : ' ACCEPTED: ' + bad.filter(t => CR.parseRecipient(t).ok).join(' | '));
  // N2
  let L = newLedger();
  const s1 = share(CR, L, 'Crew.One@Example.com');
  const u = L.users[0], q = L.requests[0];
  r.N2 = s1.plan.ok && s1.plan.via === 'mailto' && L.users.length === 1 && L.requests.length === 1 && L.updates.length === 1 && s1.wrote.user && s1.wrote.request && s1.wrote.update &&
    u.email === 'Crew.One@Example.com' && u.name === 'Crew.One@Example.com' && u.islocked === 'N' && u.notificationtype === 'X' && !('phone' in u) &&
    q.salesrep_id === u.id && q.fields.r_requesttype_id === SITE.typeId && q.fields.r_status_id === SITE.openStatusId && q.fields.c_project_id === 7 && q.fields.r_request_uu === 'rq-1' &&
    s1.plan.link === LINK + '&req=rq-1' && L.updates[0].text.split('\n').pop() === LINK + '&req=rq-1' && /45 mm, tolerance 25 mm/.test(L.updates[0].text);
  d.N2 = 'users=' + L.users.length + ' requests=' + L.requests.length + ' updates=' + L.updates.length + ' link=' + s1.plan.link.slice(-40) + ' salesrep=' + q.salesrep_id + '/' + u.id;
  // N3: second share, same address in another case
  const s2 = share(CR, L, 'crew.one@EXAMPLE.com');
  r.N3 = s2.plan.user.mode === 'found' && s2.plan.thread.mode === 'thread' && L.users.length === 1 && L.requests.length === 1 && L.updates.length === 2 && !s2.wrote.user && !s2.wrote.request && s2.wrote.update &&
    s2.plan.reqUU === 'rq-1' && s2.plan.link === LINK + '&req=rq-1';
  d.N3 = 'user=' + s2.plan.user.mode + ' thread=' + s2.plan.thread.mode + ' users=' + L.users.length + ' requests=' + L.requests.length + ' updates=' + L.updates.length;
  // N4: a different address
  const s3 = share(CR, L, 'crew.two@example.com');
  r.N4 = s3.plan.user.mode === 'create' && s3.plan.thread.mode === 'new' && L.users.length === 2 && L.requests.length === 2 && s3.plan.reqUU !== s2.plan.reqUU && L.requests[1].salesrep_id === L.users[1].id;
  d.N4 = 'users=' + L.users.length + ' requests=' + L.requests.length + ' uu ' + s2.plan.reqUU + ' vs ' + s3.plan.reqUU;
  // N5: phones
  L = newLedger();
  const p1 = share(CR, L, '+60 12-345 6789'), p2 = share(CR, L, '0060123456789');
  r.N5 = p1.plan.via === 'wa' && p1.plan.user.mode === 'create' && L.users[0].phone === '+60123456789' && !('email' in L.users[0]) && p2.plan.user.mode === 'found' && p2.plan.thread.mode === 'thread' && L.requests.length === 1 && L.updates.length === 2;
  d.N5 = 'phone stored=' + L.users[0].phone + ' second: user=' + p2.plan.user.mode + ' thread=' + p2.plan.thread.mode + ' requests=' + L.requests.length;
  // N6
  L = newLedger();
  const iv = share(CR, L, 'nobody');
  r.N6 = iv.plan.ok === false && !iv.plan.url && L.users.length === 0 && L.requests.length === 0 && L.updates.length === 0 && /refused=invalid-recipient/.test(CR.requestLine(iv.plan));
  d.N6 = 'ok=' + iv.plan.ok + ' why=' + iv.plan.why + ' line=' + CR.requestLine(iv.plan);
  // N7: no login
  L = newLedger();
  const nl = share(CR, L, 'crew.one@example.com', { login: null });
  r.N7 = nl.plan.ok && nl.plan.write === false && nl.plan.refused === 'no-login' && nl.plan.user === null && nl.plan.thread === null && nl.plan.reqUU === null && L.users.length === 0 && L.requests.length === 0 && L.updates.length === 0 &&
    nl.plan.link.indexOf('req=') < 0 && /^mailto:crew\.one@example\.com\?subject=/.test(nl.plan.url) && /refused=no-login/.test(CR.requestLine(nl.plan));
  d.N7 = 'write=' + nl.plan.write + ' refused=' + nl.plan.refused + ' link_has_req=' + (nl.plan.link.indexOf('req=') >= 0) + ' rows=' + (L.users.length + L.requests.length + L.updates.length) + ' line=' + CR.requestLine(nl.plan);
  // N8: closed thread / other person's thread
  L = newLedger([{ id: 5, email: 'a@example.com', isactive: 'Y' }, { id: 6, email: 'b@example.com', isactive: 'Y' }],
    [{ id: 51, uu: 'old', salesrep_id: 5, r_requesttype_id: SITE.typeId, isopen: 'N', created: '2026-01-01 00:00:00' }, { id: 61, uu: 'theirs', salesrep_id: 6, r_requesttype_id: SITE.typeId, isopen: 'Y', created: '2026-01-02 00:00:00' },
      { id: 52, uu: 'othertype', salesrep_id: 5, r_requesttype_id: 12345, isopen: 'Y', created: '2026-01-03 00:00:00' }]);
  const cl = share(CR, L, 'a@example.com');
  r.N8 = cl.plan.user.mode === 'found' && cl.plan.user.id === 5 && cl.plan.thread.mode === 'new' && cl.plan.reqUU === 'rq-1';
  d.N8 = 'user=' + cl.plan.user.mode + '#' + cl.plan.user.id + ' thread=' + cl.plan.thread.mode + ' (closed, other-person and other-type Requests ignored)';
  // N9: no site task rows
  L = newLedger();
  const ns = share(CR, L, 'crew.one@example.com', { site: null });
  r.N9 = ns.plan.write === false && ns.plan.refused === 'no-site-task-type' && L.requests.length === 0 && ns.plan.link.indexOf('req=') < 0;
  d.N9 = 'write=' + ns.plan.write + ' refused=' + ns.plan.refused;
  // N10: urls
  const m = CR.planShare({ recipient: 'crew.one@example.com', login: LOGIN, users: [], requests: [], site: SITE, projectId: null, docNo: '1000000', userDefaults: {}, clash: CLASH, linkFor, newUU: { request: 'rq-9', user: 'us-9' }, now: 'x' });
  const w = CR.planShare({ recipient: '+60 12 345 6789', login: LOGIN, users: [], requests: [], site: SITE, projectId: null, docNo: '1000000', userDefaults: {}, clash: CLASH, linkFor, newUU: { request: 'rq-8', user: 'us-8' }, now: 'x' });
  const body = decodeURIComponent((m.url.split('&body=')[1]) || ''), wtext = decodeURIComponent((w.url.split('?text=')[1]) || '');
  r.N10 = m.url.indexOf('mailto:crew.one@example.com?subject=') === 0 && body.indexOf(LINK + '&req=rq-9') > 0 && body.indexOf('Storey Level 2') > 0 && w.url.indexOf('https://wa.me/60123456789?text=') === 0 && wtext.indexOf(LINK + '&req=rq-8') > 0 &&
    !('c_project_id' in m.thread.fields);
  d.N10 = 'mailto=' + m.url.slice(0, 60) + '… wa=' + w.url.slice(0, 45) + '… project field absent without a project=' + !('c_project_id' in m.thread.fields);
  // N11: masks
  const lines = [CR.requestLine(m), CR.shareLine('mailto', m, true), CR.requestLine(w), CR.shareLine('wa', w, true)].join('\n');
  r.N11 = lines.indexOf('crew.one@example.com') < 0 && lines.indexOf('123456789') < 0 && /assignee=c\*\*\*@example\.com/.test(lines) && /assignee=\+60\*\*\*89/.test(lines);
  d.N11 = lines.replace(/\n/g, ' ## ');
  return { r, d };
}

(async () => {
  const N = nodeCases(load(SRC));
  S('── PART 1 (node): the pure decision ──');
  [['N1', 'recipient parsing: valid accepted, ten invalid refused with a reason'], ['N2', 'first share: user created from what was typed, ONE Request (type, status, assignee, project), ONE Update, link carries req'],
    ['N3', 'second share, same address (other case): same user, same Request, second Update, same req'], ['N4', 'a different address: a second user and a second thread'], ['N5', 'a phone typed another way finds the same assignee (digits)'],
    ['N6', 'an invalid recipient: nothing planned, nothing written'], ['N7', 'no ERP login: addressed share, nothing written, no req on the link, one line says so'], ['N8', 'a closed thread, another person\'s thread and another type are not taken'],
    ['N9', 'no Site Task Request Type: nothing written, said so'], ['N10', 'addressed URLs (mailto: / wa.me/) hold the link with req only when a Request exists'], ['N11', 'log lines carry a masked assignee']]
    .forEach(([k, what]) => check(k + ' ' + what, N.r[k] === true, N.d[k]));

  // red controls (node)
  const reds = [];
  function red(id, what, mutSrc, expectCase) {
    const M = nodeCases(load(mutSrc)), caught = M.r[expectCase] === false;
    S('§W-CLASH-REQUEST RED ' + id + ' ' + what + ' -> ' + expectCase + ' ' + (caught ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + M.d[expectCase]); reds.push(caught);
  }
  red('R1', 'thread lookup removed', mutate(SRC, 'if (open.length) {', 'if (false) {'), 'N3');
  red('R2', 'recipient not stored on the user', mutate(SRC, "if (p.kind === 'email') uf.email = p.value; else uf.phone = p.value;", ''), 'N3');
  red('R3', 'the link carries req although nothing was written', mutate(SRC, 'out.link = inp.linkFor(out.reqUU)', "out.link = inp.linkFor('some-uu')"), 'N7');
  red('R4', 'a number without a country code accepted', mutate(SRC, "if (!plus) return { ok: false, why: 'no-country-code' };", ''), 'N1');

  // ───────────────────────────────────────────────── PART 2: headless ─────────────────────────────────────────────────
  let part = 'node', popOk = true, offPop = false;
  if (!NODE_ONLY) {
    part = 'all';
    const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
    const lib = require('./lib_request_fixture.js');
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/viewer/viewer.html';
      fs.readFile(path.join(ROOT, p), (e, buf) => { if (e) { res.writeHead(404); res.end('404 ' + p); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(buf); });
    });
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    const browser = await chromium.launch();
    const DESK = { viewport: { width: 1600, height: 900 } };
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const waitLine = async (cons, re, ms, from) => { for (let i = 0; i < (ms || 20000) / 200; i++) { const l = cons.slice(from || 0).find(t => re.test(t)); if (l) return l; await sleep(200); } return null; };
    // flag === false opens the page with the WO-49 switch OFF (no query, nothing in storage); anything else opens it ON (?clashrequest=1). mut = [{file, from, to}]: those viewer files are served mutated (red controls); hits counts them.
    async function viewer(ctx, flag, mut) {
      const page = await ctx.newPage(), cons = [], reqs = [], errs = [], hits = {};
      page.on('console', m => cons.push(m.text())); page.on('request', r => reqs.push(r.url())); page.on('pageerror', e => errs.push(String(e.message).slice(0, 200))); page.on('dialog', d => d.dismiss().catch(() => {}));
      for (const m of (mut || [])) await page.route(u => u.pathname === '/viewer/' + m.file, async rt => { hits[m.file] = (hits[m.file] || 0) + 1; await rt.fulfill({ status: 200, contentType: 'text/javascript', body: mutate(fs.readFileSync(path.join(ROOT, 'viewer', m.file), 'utf8'), m.from, m.to) }); });
      await page.goto(base + '/viewer/viewer.html?db=buildings/Duplex_extracted.db' + (flag === false ? '' : '&clashrequest=1'), { waitUntil: 'domcontentloaded' });
      let ready = false;
      for (let i = 0; i < 240 && !ready; i++) { await page.waitForTimeout(1000);
        ready = await page.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length && APP.streaming === false && window._shortcuts && APP.lazy)).catch(() => false); }
      if (ready) await page.waitForTimeout(1500);
      return { page, cons, reqs, errs, ready, hits };
    }
    // the clash list of the first pair that has rows (the same path the user takes); returns the clash tuples
    async function clashList(page) {
      await page.evaluate(() => window._shortcuts.c());
      for (let i = 0; i < 60 && !(await page.evaluate(() => !!(APP._clashMatrixDiv && APP._clashMatrixDiv.querySelector('[data-pair]')))); i++) await page.waitForTimeout(250);
      await page.waitForTimeout(3000);
      const pairs = await page.evaluate(() => [...APP._clashMatrixDiv.querySelectorAll('[data-pair]')].map(c => c.getAttribute('data-pair')));
      for (const pk of pairs) {
        await page.evaluate(k => { APP._clashMatrixDiv.querySelector('[data-pair="' + k + '"]').click(); }, pk);
        for (let i = 0; i < 40; i++) { await page.waitForTimeout(300); if (await page.evaluate(() => !!(APP._clashListDiv && APP._clashListDiv.querySelector('[data-clash-idx]')))) break; }
        await page.waitForTimeout(300);
        const cl = await page.evaluate(() => (APP._currentClashes || []).map(c => c.slice(0, 9)));
        if (cl.length) return { pairs, pair: pk, clashes: cl };
        if (!(await page.evaluate(() => !!APP._clashMatrixDiv))) { await page.evaluate(() => window._shortcuts.c()); await page.waitForTimeout(3500); }
      }
      return { pairs, pair: null, clashes: [] };
    }
    const Q = (page, sql, p) => page.evaluate(async ([s, a]) => { const RL = await APP.requestLedger(); await RL.who(); return RL.rows(s, a || []); }, [sql, p || []]);
    const count = async (page, t) => (await Q(page, 'SELECT COUNT(*) AS n FROM ' + t))[0].n;
    const ownLines = (cons, from) => cons.slice(from).filter(t => /^§CLASH_(REQUEST|SHARE) /.test(t));
    // long-press the first clash row -> the snag preview; reports whether the preview is up and whether the "To a person" control is on screen
    async function longPressFirst(page) {
      const pt = await page.evaluate(() => { const r = APP._clashListDiv.querySelector('[data-clash-idx]'); r.scrollIntoView({ block: 'center' }); const b = r.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, Number(r.getAttribute('data-clash-idx'))]; });
      await page.mouse.move(pt[0], pt[1]); await page.mouse.down();
      for (let i = 0; i < 60 && !(await page.evaluate(() => document.getElementById('site-cam-preview').classList.contains('active'))); i++) await sleep(250);
      await page.mouse.up(); await sleep(1000);
      return page.evaluate(() => { const b = document.getElementById('clash-toperson-btn'), p = document.getElementById('site-cam-preview'); return { preview: !!(p && p.classList.contains('active')), btnExists: !!b, btnShown: !!(b && b.offsetWidth > 0) }; });
    }
    const counts3 = (page) => page.evaluate(async () => { await APP.lazy('missionproc'); const RL = await APP.requestLedger(); await RL.who(); const n = t => RL.rows('SELECT COUNT(*) AS n FROM ' + t, [])[0].n; return { users: n('ad_user'), reqs: n('r_request'), upd: n('r_requestupdate') }; });

    S('\n── PART 2 (headless, desktop): the real path on Duplex ──');
    const ctx = await browser.newContext(DESK);
    // the fixture: the ERP login AND a user known to the ERP by phone only, made through a real ERP page
    const fxUU = require('crypto').randomUUID();
    const FX_PHONE = '+15550100200';
    const made = await lib.createViaErp(ctx, base, [{ table: 'ad_user', fields: { name: 'Field Crew (W-CLASH-REQUEST)', phone: FX_PHONE, isactive: 'Y', ad_user_uu: fxUU, notificationtype: 'X', islocked: 'N', isexpired: 'N', isinpayroll: 'N', isfullbpaccess: 'Y', issaleslead: 'N',
      failedlogincount: 0, isaddmailtextautomatically: 'N', issupportuser: 'N', isshipto: 'N', isbillto: 'N', isnopasswordreset: 'N', isnoexpire: 'N', isvendorlead: 'N' } }]);
    const fxId = made[fxUU];
    S('§W-CLASH-REQUEST FIXTURE user (phone only) id=' + fxId + ' made through the ERP page; the ERP login is recorded by the same page');
    const V = await viewer(ctx);
    S('§W-CLASH-REQUEST FIXTURE viewer ready=' + V.ready + ' errors=' + V.errs.length);
    // ── WO-49 OFF cases: the switch is not set on this page (nothing in storage, no query) ──
    {
      const V0 = await viewer(ctx, false);
      if (!V0.ready) check('O0 the OFF viewer page is ready', false, 'not ready');
      else {
        const flag0 = V0.cons.find(t => /^§CLASH_REQUEST_FLAG /.test(t)), flagOn = V.cons.find(t => /^§CLASH_REQUEST_FLAG /.test(t));
        const CL0 = await clashList(V0.page);
        offPop = CL0.clashes.length > 0;
        if (!offPop) check('O1 a clash list with rows (OFF page)', false, 'VACUOUS: no clash in the model');
        else {
          const lp = await longPressFirst(V0.page);
          const api = await V0.page.evaluate(() => ({ on: APP.clashRequestOn(), fn: typeof APP.clashRequestOn }));
          check('O1 switch OFF (default): boot line on=0 source=default; the snag preview of a clash opens and has NO "To a person" control; the ON page logs on=1 source=query',
            /^§CLASH_REQUEST_FLAG on=0 source=default$/.test(flag0 || '') && /^§CLASH_REQUEST_FLAG on=1 source=query$/.test(flagOn || '') && api.on === false && lp.preview && !lp.btnShown, JSON.stringify({ flag0, flagOn, api, lp }));
          const c0 = (await V0.page.evaluate(() => APP._currentClashes.map(x => x.slice(0, 9))))[0];
          const before = await counts3(V0.page), l0 = V0.cons.length;
          const off = await V0.page.evaluate(async (c) => { const a = await APP.shareClashToPerson(c, 'off.case@example.com'), b = await APP.openClashRecipient(c);
            return { share: a, open: b, sheet: !!document.getElementById('clashreq-to') || !!document.getElementById('clashreq-panel'), link: APP._buildClashDeepLink(c) }; }, c0);
          const after = await counts3(V0.page), ou = await Q(V0.page, "SELECT COUNT(*) AS n FROM ad_user WHERE lower(email) = 'off.case@example.com'"), lines0 = ownLines(V0.cons, l0);
          check('O2 switch OFF: shareClashToPerson and openClashRecipient return refused:off, no sheet opens, user/Request/Update counts unchanged (' + JSON.stringify(before) + '), no row for the address, §CLASH_REQUEST refused=off logged and no §CLASH_SHARE, the built link has no req',
            off.share.ok === false && off.share.refused === 'off' && off.open.ok === false && off.open.refused === 'off' && !off.sheet && JSON.stringify(before) === JSON.stringify(after) && ou[0].n === 0 &&
            lines0.length === 2 && lines0.every(t => t === '§CLASH_REQUEST refused=off') && off.link.indexOf('&req=') < 0 && /#clash=/.test(off.link), JSON.stringify({ off, before, after, lines0 }));
          const sw = await V0.page.evaluate(() => { const r = {}; try { localStorage.setItem('bim_clash_request', '1'); r.storageOn = APP.clashRequestOn(); } finally { localStorage.removeItem('bim_clash_request'); }
            r.afterRemove = APP.clashRequestOn(); history.replaceState(null, '', location.pathname + location.search + '#clashrequest=1'); r.hash = APP.clashRequestOn(); history.replaceState(null, '', location.pathname + location.search); return r; });
          check('O3 the switch is read live from this device\'s storage (bim_clash_request=1 -> on, removed -> off) and a hash clashrequest=1 does NOT switch it on', sw.storageOn === true && sw.afterRemove === false && sw.hash === false, JSON.stringify(sw));
        }
      }
      await V0.page.close();
    }
    if (!V.ready) { check('H0 the viewer page is ready', false, 'not ready'); popOk = false; }
    else {
      const CL = await clashList(V.page);
      popOk = CL.clashes.length > 0;
      S('§W-CLASH-REQUEST POPULATION pairs=' + CL.pairs.join(',') + ' pair=' + CL.pair + ' clashes=' + CL.clashes.length);
      if (!popOk) check('H0 a clash list with rows', false, 'VACUOUS: no clash in the model');
      else {
        const c = CL.clashes[0];
        const nLoaded0 = V.reqs.filter(u => /clash_request\.js/.test(u)).length;
        // H1: long-press the first row -> snag preview -> button
        const pt = await V.page.evaluate(() => { const r = APP._clashListDiv.querySelector('[data-clash-idx]'); r.scrollIntoView({ block: 'center' }); const b = r.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2, Number(r.getAttribute('data-clash-idx'))]; });
        await V.page.mouse.move(pt[0], pt[1]); await V.page.mouse.down();
        // hold until the page's own long-press timer (350 ms) has fired: the page may be busy counting the pair, which delays the timer past a fixed hold
        for (let i = 0; i < 60 && !(await V.page.evaluate(() => document.getElementById('site-cam-preview').classList.contains('active'))); i++) await sleep(250);
        await V.page.mouse.up(); await sleep(1000);
        const snag = await V.page.evaluate(() => { const b = document.getElementById('clash-toperson-btn'), p = document.getElementById('site-cam-preview'); return { preview: !!(p && p.classList.contains('active')), btn: !!(b && b.offsetWidth > 0), text: b ? b.textContent : null }; });
        const cc = (await V.page.evaluate(() => APP._currentClashes.map(x => x.slice(0, 9))))[pt[2]];
        // the button is not offered on a phone profile (an HQ action)
        const phoneHidden = await V.page.evaluate((idx) => { const was = window._caps.phone; window._caps.phone = true; APP._clashPersonButton(idx); const b = document.getElementById('clash-toperson-btn'), hid = !b || b.style.display === 'none'; window._caps.phone = was; APP._clashPersonButton(idx); return hid; }, pt[2]);
        const nLoaded1 = V.reqs.filter(u => /clash_request\.js/.test(u)).length;
        const k0 = V.cons.length;
        await V.page.evaluate(() => document.getElementById('clash-toperson-btn').click());
        for (let i = 0; i < 150 && !(await V.page.evaluate(() => !!document.getElementById('clashreq-to'))); i++) await sleep(200);
        const nLoaded2 = V.reqs.filter(u => /clash_request\.js/.test(u)).length;
        for (let i = 0; i < 50 && !(await V.page.evaluate(() => document.querySelectorAll('#clashreq-users option').length)); i++) await sleep(200);   // the suggestions are read from the ledger after the sheet is up
        const sheet = await V.page.evaluate(() => { const i = document.getElementById('clashreq-to'); return { input: !!i, previewClosed: !document.getElementById('site-cam-preview').classList.contains('active'), options: document.querySelectorAll('#clashreq-users option').length }; });
        check('H1 the long-press opens the snag preview with "To a person" (desktop); hidden on a phone profile; clash_request.js requested 0 times before the button, once after; the sheet opens with the ERP\'s known users as suggestions',
          snag.preview && snag.btn && phoneHidden && nLoaded0 === 0 && nLoaded1 === 0 && nLoaded2 === 1 && sheet.input && sheet.previewClosed && sheet.options > 0, JSON.stringify({ snag, phoneHidden, loaded: [nLoaded0, nLoaded1, nLoaded2], sheet, row: pt[2] }));

        // independent expectations from the model and the clash row
        const exp = await V.page.evaluate((c) => { const sr = APP.dbQuery('SELECT storey FROM elements_meta WHERE guid = ?', [c[0]]); const pr = APP.requestLedger ? null : null;
          return { storey: sr.length ? sr[0][0] : '?', overlap_mm: Math.round(c[8] * 1000), building: APP.activeBuilding }; }, cc);
        const projRow = (await Q(V.page, 'SELECT c_project_id AS id FROM c_project WHERE value = ?', [exp.building]))[0];

        // H2: an invalid recipient typed in the sheet
        const u0 = await count(V.page, 'ad_user'), r0 = await count(V.page, 'r_request'), l0 = V.cons.length;
        await V.page.fill('#clashreq-to', 'nobody'); await V.page.click('#clashreq-go'); await sleep(1200);
        const bad = await V.page.evaluate(() => document.getElementById('clashreq-msg').textContent);
        const u1 = await count(V.page, 'ad_user'), r1 = await count(V.page, 'r_request');
        const badLines = ownLines(V.cons, l0);
        check('H2 an invalid recipient: the sheet says what to type, no §CLASH_SHARE, the user and Request counts are unchanged (' + u0 + '/' + r0 + ')', /email|phone/i.test(bad) && u1 === u0 && r1 === r0 && !badLines.some(t => /^§CLASH_SHARE/.test(t)), JSON.stringify({ bad, badLines }));

        // H3: a new address typed in the sheet
        const ADDR = 'Crew.One@example.com';
        const l1 = V.cons.length;
        await V.page.fill('#clashreq-to', ADDR); await V.page.click('#clashreq-go');
        const shareLine = await waitLine(V.cons, /^§CLASH_SHARE /, 60000, l1); await sleep(500);
        const lines3 = ownLines(V.cons, l1); S('   ' + lines3.join('\n   '));
        // the Site Task rows are ensured in the store by the first share itself (A._siteTaskRows), so the type is read AFTER it
        const typeRow = (await Q(V.page, "SELECT r_requesttype_id AS id FROM r_requesttype WHERE name = 'Site Task' AND isactive = 'Y'"))[0];
        const send = await V.page.evaluate(() => { const a = document.getElementById('clashreq-send'); return a ? { href: a.href, text: a.textContent } : null; });
        const usr = (await Q(V.page, 'SELECT ad_user_id AS id, name, email, phone, isactive FROM ad_user WHERE lower(email) = ?', [ADDR.toLowerCase()]));
        const reqs3 = usr.length ? await Q(V.page, 'SELECT r_request_id AS id, r_request_uu AS uu, salesrep_id, r_requesttype_id, r_status_id, summary, documentno, c_project_id FROM r_request WHERE salesrep_id = ?', [usr[0].id]) : [];
        const upd3 = reqs3.length ? await Q(V.page, 'SELECT result FROM r_requestupdate WHERE r_request_id = ?', [reqs3[0].id]) : [];
        const act3 = reqs3.length ? (await Q(V.page, 'SELECT COUNT(*) AS n FROM r_requestaction WHERE r_request_id = ?', [reqs3[0].id]))[0].n : -1;
        const uu1 = reqs3.length ? reqs3[0].uu : null;
        const sum = ('Clash: ' + cc[4] + ' vs ' + cc[5] + ' — ' + cc[6] + ' / ' + cc[7]).slice(0, 255);
        const hrefDec = send ? decodeURIComponent(send.href) : '';
        const updTxt = upd3.length ? upd3[0].result : '';
        const link3 = updTxt.split('\n').pop();
        const h3 = { says: /user=new request=new update=1/.test(lines3.join('\n')), shareLine: /^§CLASH_SHARE via=mailto to=c\*\*\*@example\.com req=1/.test(shareLine || ''), user: usr.length === 1 && usr[0].email === ADDR && usr[0].name === ADDR,
          request: reqs3.length === 1 && !!typeRow && reqs3[0].r_requesttype_id === typeRow.id && reqs3[0].summary === sum && !!reqs3[0].documentno && (projRow ? reqs3[0].c_project_id === projRow.id : reqs3[0].c_project_id == null) && act3 === 0,
          update: upd3.length === 1 && updTxt.indexOf('Storey ' + exp.storey + ' \u2014 ' + exp.overlap_mm + ' mm') > 0 && /#clash=/.test(link3) && link3.slice(-('&req=' + uu1).length) === '&req=' + uu1,
          send: !!send && send.href.indexOf('mailto:' + ADDR + '?subject=') === 0 && hrefDec.indexOf('&req=' + uu1) > 0 };
        S('§W-CLASH-REQUEST H3 parts ' + JSON.stringify(h3) + ' expected storey=' + exp.storey + ' overlap_mm=' + exp.overlap_mm);
        check('H3 a new address: §CLASH_REQUEST user=new request=new update=1; the user holds the typed email; ONE Request of the Site Task type, assigned, summary = the clash, no History row; ONE Update with the clash numbers and the link ending &req=<uu>; the Send link is mailto: with that link',
          h3.says && h3.shareLine && h3.user && h3.request && h3.update && h3.send,
          JSON.stringify({ user: usr, req: reqs3.map(r => ({ id: r.id, uu: r.uu, type: r.r_requesttype_id, summary_ok: r.summary === sum, doc: r.documentno, proj: r.c_project_id })), expectProject: projRow || null, updates: upd3.length, actions: act3, link: link3, send: send && send.href.slice(0, 60) }));

        // H4: the same address again (another case) through the same function the sheet calls
        const l2 = V.cons.length;
        const res4 = await V.page.evaluate(async (c) => { const r = await APP.shareClashToPerson(c, 'CREW.one@Example.com'); return { via: r.via, req: r.req, wrote: r.wrote, link: r.link, error: r.error }; }, cc);
        const lines4 = ownLines(V.cons, l2); S('   ' + lines4.join('\n   '));
        const reqs4 = await Q(V.page, 'SELECT r_request_id AS id, r_request_uu AS uu FROM r_request WHERE salesrep_id = ?', [usr[0].id]);
        const upd4 = await Q(V.page, 'SELECT result FROM r_requestupdate WHERE r_request_id = ?', [reqs3[0].id]);
        const act4 = (await Q(V.page, 'SELECT COUNT(*) AS n FROM r_requestaction WHERE r_request_id = ?', [reqs3[0].id]))[0].n;
        const users4 = await Q(V.page, 'SELECT ad_user_id AS id FROM ad_user WHERE lower(email) = ?', [ADDR.toLowerCase()]);
        check('H4 the same address again: user=found request=thread update=1; still ONE user, ONE Request, TWO Updates, History rows still 0, the link carries the same req',
          /user=found request=thread update=1/.test(lines4.join('\n')) && users4.length === 1 && reqs4.length === 1 && reqs4[0].uu === uu1 && upd4.length === 2 && act4 === 0 && res4.req === uu1 && res4.link.slice(-('&req=' + uu1).length) === '&req=' + uu1 && !res4.wrote.request && !res4.wrote.user && res4.wrote.update,
          JSON.stringify({ users: users4.length, requests: reqs4.length, updates: upd4.length, actions: act4, res4 }));

        // H5: a different address -> a second thread
        const res5 = await V.page.evaluate(async (c) => { const r = await APP.shareClashToPerson(c, 'crew.two@example.com'); return { req: r.req, wrote: r.wrote, error: r.error }; }, cc);
        const typeCount = (await Q(V.page, 'SELECT COUNT(*) AS n FROM r_request WHERE r_requesttype_id = ? AND salesrep_id <> ?', [typeRow.id, usr[0].id]))[0].n;
        check('H5 a different address: a second user, a second Request thread with a different UU', res5.wrote.user && res5.wrote.request && res5.wrote.update && !!res5.req && res5.req !== uu1 && typeCount >= 1, JSON.stringify({ res5, uu1, other_site_task_requests: typeCount }));

        // H6: the fixture user (phone only, made in the ERP)
        const l6 = V.cons.length;
        const res6 = await V.page.evaluate(async (c) => { const r = await APP.shareClashToPerson(c, '00 1 555 0100 200'); return { via: r.via, req: r.req, wrote: r.wrote, url: r.url, error: r.error }; }, cc);
        const lines6 = ownLines(V.cons, l6); S('   ' + lines6.join('\n   '));
        const reqs6 = await Q(V.page, 'SELECT r_request_id AS id, r_request_uu AS uu, salesrep_id FROM r_request WHERE r_request_uu = ?', [res6.req]);
        const usersFx = await Q(V.page, "SELECT ad_user_id AS id FROM ad_user WHERE replace(replace(replace(phone,'+',''),' ',''),'-','') = '15550100200'");
        check('H6 the user the ERP already holds (phone only): user=found, a new Request assigned to that user\'s id, the URL is https://wa.me/15550100200',
          /user=found request=new update=1/.test(lines6.join('\n')) && res6.via === 'wa' && res6.url.indexOf('https://wa.me/15550100200?text=') === 0 && usersFx.length === 1 && usersFx[0].id === fxId && reqs6.length === 1 && String(reqs6[0].salesrep_id) === String(fxId) && !res6.wrote.user,
          JSON.stringify({ res6: { via: res6.via, wrote: res6.wrote, url: res6.url.slice(0, 40) }, fxId, usersFx, reqs6 }));

        // H7: a fresh ERP page shows the thread
        const E = await ctx.newPage();
        await E.goto(base + '/erp/idempiere.html?login=GardenAdmin&window=232', { waitUntil: 'load' });
        await E.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 90000 }); await sleep(1500);
        const ev = await E.evaluate((uu) => window.__crud.withModelTrx(q => {
          const r = q('SELECT r.r_request_id AS id, r.salesrep_id, s.name AS status, r.summary FROM r_request r JOIN r_status s ON s.r_status_id = r.r_status_id WHERE r.r_request_uu = ?', [uu])[0] || null;
          const u = r ? q('SELECT name, email FROM ad_user WHERE ad_user_id = ?', [r.salesrep_id])[0] : null;
          const ups = r ? q('SELECT result FROM r_requestupdate WHERE r_request_id = ? ORDER BY ABS(r_requestupdate_id)', [r.id]) : [];
          const act = r ? q('SELECT COUNT(*) AS n FROM r_requestaction WHERE r_request_id = ?', [r.id])[0].n : -1;
          return { r, u, ups: ups.map(x => x.result), act };
        }), uu1);
        await E.close();
        check('H7 a fresh ERP page shows the thread: the Request, its assignee, TWO Updates (the second after the first), History 0', !!ev.r && !!ev.u && ev.u.email === ADDR && ev.ups.length === 2 && ev.ups.every(t => t.split('\n').pop().slice(-('&req=' + uu1).length) === '&req=' + uu1) && ev.act === 0,
          JSON.stringify({ status: ev.r && ev.r.status, assignee: ev.u && ev.u.email, updates: ev.ups.length, history: ev.act }));
        S('§W-CLASH-REQUEST H3-H7 Request read back in the ERP page: uu=' + uu1 + ' status=' + (ev.r && ev.r.status) + ' updates=' + ev.ups.length + ' history_rows=' + ev.act + ' assignee=' + (ev.u && ev.u.name));
        // RED R5 / R6 (browser): the gates removed, the switch OFF -> the control appears / a Request is written (each must be DETECTED)
        const gateLine = SRC.split('\n').find(l => l.indexOf('refused: \'off\' }; }   // WO-49: the switch (viewer/config.js) is off - nothing is read or written') > 0);
        const snagGate = " || !(A.clashRequestOn && A.clashRequestOn())";
        // a context of its own (no service worker, so the mutated files are really served), with its own ERP login made through a real ERP page
        const ctx3 = await browser.newContext(Object.assign({ serviceWorkers: 'block' }, DESK));
        await lib.createViaErp(ctx3, base, [{ table: 'ad_user', fields: { name: 'Red Control Crew (W-CLASH-REQUEST)', phone: '+15550100300', isactive: 'Y', ad_user_uu: require('crypto').randomUUID(), notificationtype: 'X', islocked: 'N', isexpired: 'N', isinpayroll: 'N', isfullbpaccess: 'Y', issaleslead: 'N',
          failedlogincount: 0, isaddmailtextautomatically: 'N', issupportuser: 'N', isshipto: 'N', isbillto: 'N', isnopasswordreset: 'N', isnoexpire: 'N', isvendorlead: 'N' } }]);
        const Vr = await viewer(ctx3, false, [{ file: 'clash_snag.js', from: snagGate, to: '' }, { file: 'clash_request.js', from: gateLine.trim(), to: '' }]);
        let r5 = false, r6 = false;
        if (Vr.ready && Vr.hits['clash_snag.js'] && Vr.hits['clash_request.js'] !== 0) {
          await clashList(Vr.page); const lpr = await longPressFirst(Vr.page);
          r5 = lpr.preview && lpr.btnShown;
          S('§W-CLASH-REQUEST RED R5 the gate removed from clash_snag.js (switch OFF) -> the control ' + (r5 ? 'APPEARS (detected)' : 'is still hidden (control not detected)') + ' ' + JSON.stringify({ lpr, hits: Vr.hits }));
          const ccr = (await Vr.page.evaluate(() => APP._currentClashes.map(x => x.slice(0, 9))))[0];
          await Vr.page.evaluate(() => APP.lazy('missionproc'));
          const rr = await Vr.page.evaluate(async (c) => { const r = await APP.shareClashToPerson(c, 'red.control@example.com'); return { refused: r.refused || null, wrote: r.wrote || null }; }, ccr);
          r6 = !!rr.wrote && rr.wrote.request === true && rr.wrote.update === true;
          S('§W-CLASH-REQUEST RED R6 the gate removed from shareClashToPerson (switch OFF) -> ' + (r6 ? 'a Request is WRITTEN (detected)' : 'nothing written (control not detected)') + ' ' + JSON.stringify({ rr, hits: Vr.hits }));
        } else S('§W-CLASH-REQUEST RED R5/R6 not run: page ready=' + Vr.ready + ' mutated files served=' + JSON.stringify(Vr.hits));
        reds.push(r5, r6);
        await ctx3.close(); await ctx.close();

        // H8: a browser with NO ERP login
        const ctx2 = await browser.newContext(DESK), V2 = await viewer(ctx2);
        let h8 = false;
        if (V2.ready) {
          await clashList(V2.page);
          const cc2 = (await V2.page.evaluate(() => APP._currentClashes.map(x => x.slice(0, 9))))[0];
          const before = await V2.page.evaluate(async () => { await APP.lazy('missionproc'); const RL = await APP.requestLedger(); const n = t => RL.rows('SELECT COUNT(*) AS n FROM ' + t, [])[0].n; return { users: n('ad_user'), reqs: n('r_request'), upd: n('r_requestupdate') }; });
          const lq = V2.cons.length;
          const r8 = await V2.page.evaluate(async (c) => { const r = await APP.shareClashToPerson(c, 'crew.one@example.com'); return { refused: r.refused, via: r.via, url: r.url, link: r.link, wrote: r.wrote, req: r.req }; }, cc2);
          const after = await V2.page.evaluate(async () => { const RL = await APP.requestLedger(); const n = t => RL.rows('SELECT COUNT(*) AS n FROM ' + t, [])[0].n; return { users: n('ad_user'), reqs: n('r_request'), upd: n('r_requestupdate') }; });
          const lines8 = ownLines(V2.cons, lq); S('   ' + lines8.join('\n   '));
          h8 = r8.refused === 'no-login' && !r8.wrote.user && !r8.wrote.request && !r8.wrote.update && r8.req === null && r8.link.indexOf('req=') < 0 && r8.url.indexOf('mailto:crew.one@example.com?subject=') === 0 &&
            JSON.stringify(before) === JSON.stringify(after) && /refused=no-login/.test(lines8.join('\n')) && /^§CLASH_SHARE via=mailto to=c\*\*\*@example\.com req=0/m.test(lines8.join('\n'));
          check('H8 no ERP login: the share goes out addressed (mailto:), nothing is written (user/Request/Update counts ' + JSON.stringify(before) + ' unchanged), the link has no req, one line says refused=no-login', h8, JSON.stringify({ r8: { refused: r8.refused, wrote: r8.wrote, req: r8.req, link_has_req: r8.link.indexOf('req=') >= 0 }, before, after }));
        } else { check('H8 the second browser is ready', false, 'not ready'); popOk = false; }
        await ctx2.close();
      }
    }
    await browser.close(); server.close();
  }

  const redsNeeded = NODE_ONLY ? 4 : 6, allReds = reds.length === redsNeeded && reds.every(Boolean);
  if (!NODE_ONLY && !offPop) popOk = false;
  const verdict = fails ? 'FAIL' : (!allReds || !popOk ? 'INCONCLUSIVE' : 'PASS(part=' + part + ')');
  S('§W-CLASH-REQUEST checks=' + checks + ' fail=' + fails + ' reds=' + reds.filter(Boolean).length + '/' + redsNeeded + ' detected population=' + (popOk ? 'ok' : 'VACUOUS') + ' verdict=' + verdict);
  if (!NODE_ONLY) fs.writeFileSync(path.join(__dirname, 'witness_clash_request.log'), log.join('\n') + '\n');
  process.exit(verdict.indexOf('PASS') === 0 ? 0 : 1);
})().catch(e => { S('§W-CLASH-REQUEST FATAL ' + (e && e.stack || e)); if (!NODE_ONLY) fs.writeFileSync(path.join(__dirname, 'witness_clash_request.log'), log.join('\n') + '\n'); process.exit(1); });
