// ⚠ DO NOT REMOVE — WITNESS W-CLASH-REPLY (2026-11-29, bim-compiler prompts/MOBILE_PERF.md WO-44 "Reply on the clash view"). READ viewer/tests/witness_clash_reply.log AFTER EVERY RUN; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: "a worker's answer lands on the SAME thread the office opened, once". A worker who opened a shared clash link (#clash=…&req=<Request UU>) gets a Reply beside Go there;
//   the answer (note / photo / voice) is ONE Update on that Request, written into the ERP ledger on THIS device through A.requestLedger(); file bytes never go into an op; no ERP login -> nothing written;
//   a Request that is not on this device -> refused with one plain line (WO-44 stop condition 1: two creates of one UU would be TWO rows, so the "create it here under the same UU" path is not built).
// PART 1 — NODE (the pure buildReplyOps over the REAL request rules erp/request_changed.js requestOps, on a sql.js copy of the ERP seed with one Request in it):
//   N1 a Request found here -> exactly ONE Update (CRUD_CREATE r_requestupdate), NO new Request, the Update's text = the note, its UU = the one given
//   N2 a second Reply -> a second Update with another UU; over the two replies: 2 Updates, 0 Requests created
//   N3 no ERP login -> nothing built, the op maker is never called
//   N4 files: length and SHA-256 are those of the bytes (independent node:crypto); the line is `photo|voice|file: <name> (<n> B, sha256 <12>)`; the text = note + one line per file; a files-only reply works
//   N5 the Request is not here -> refused with the exact plain line, nothing built, the op maker never called          N6 empty reply / no Request in the link -> refused, named
//   N7 the op maker's refusal is carried, not swallowed        N8 the words: 13 keys in the message table, English + the 14 locale packs        N9 wiring: lazy row `reply`, nothing at boot, no tag in the page
// PART 2 — HEADLESS PHONE, Duplex: land on #clash=A~B&req=<uu>
//   H1 §HASH_PARSE keeps req; Reply shown beside Go there (inside the viewport, to its right, nothing on top, >= 44 px); no clash_reply.js / ledger request before it is pressed
//   H2 no ERP login on this browser: Send -> refused with the ledger's own sign-in line, nothing written (update rows unchanged)
//   H3 login + the Request made through a REAL ERP page (as lib_request_fixture does); Send a note -> ONE Update on that Request (text = the clash line + the note), still ONE Request with that UU, request total unchanged, §CLASH_REPLY logged
//   H4 a second Reply -> a second Update, the first untouched     H5 a photo-typed file of known bytes -> the Update text carries its line (length + hash computed HERE); the Request's attachment row is 'fs' with
//      an index only (no bytes in the ledger row), the bytes read back from the file store hash the same; team=no-team
//   H6 the Request is not on this device (the link's uu changed) -> refused with the plain line, nothing written       H7 no page errors
// RED CONTROLS (each must be DETECTED, else the verdict is INCONCLUSIVE): R1 the login check removed -> N3 fails   R2 the thread-absent refusal removed -> N5 fails   R3 the hash cut short -> N4 fails
//   R4 (browser) `req` not read from the link (the served main.js mutated) -> no Reply on the landing: H1 fails
// WO-49 (default OFF): the Reply is part of the clash -> Request showcase behind ONE switch, A.clashRequestOn() (viewer/config.js; localStorage bim_clash_request=1, or the page QUERY clashrequest=1; never the hash).
//   Every case above opens the page with ?clashrequest=1 (switch ON). Added, with the switch OFF (neither set):
//   O1  landing on #clash=A~B&req=<uu>: §CLASH_REQUEST_FLAG on=0 source=default, §HASH_PARSE req=none, A._clashReq unset, NO Reply button, the clash itself IS reached (Go there is there), A.openClashReply undefined,
//       and none of clash_reply.js / ad_attachment.js / the ledger / the `reply` lazy row is requested
//   RED R6 (browser) the gate removed from main.js (served mutated) on an OFF page -> the Reply button appears (detected)
// Run: node viewer/tests/witness_clash_reply.js            (WCR_NODE_ONLY=1 = part 1 only: verdict then says part=node)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), vm = require('vm'), nodeCrypto = require('crypto');
const ROOT = path.join(__dirname, '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'viewer', 'clash_reply.js'), 'utf8');
const RC = require(path.join(ROOT, 'erp', 'request_changed.js'));
const log = []; let checks = 0, fails = 0;
function S(m) { log.push(m); console.log(m); }
function check(name, ok, detail) { checks++; if (!ok) fails++; S('§W-CLASH-REPLY ' + name + ' ' + (ok ? 'PASS' : 'FAIL') + (detail ? ' — ' + detail : '')); return !!ok; }
const load = (src) => { const m = { exports: {} }; vm.runInNewContext(src, { module: m, console: { log() {} }, crypto: nodeCrypto.webcrypto, Uint8Array, Array, Object, Number, String, JSON, Promise }); return m.exports; };
const mutate = (src, from, to) => { if (src.indexOf(from) < 0) throw new Error('red control: snippet not found: ' + from); return src.replace(from, to); };
const sha = (b) => nodeCrypto.createHash('sha256').update(b).digest('hex');
const uuid = () => nodeCrypto.randomUUID();
const done = () => { fs.writeFileSync(path.join(__dirname, 'witness_clash_reply.log'), log.join('\n') + '\n'); };

// ───────────────────────────────────────────────────────── PART 1: node ─────────────────────────────────────────────────────────
async function nodeCases(CR, tag) {
  const out = {};
  const initSqlJs = require(process.env.SQLJS || (os.homedir() + '/bim-ootb/node_modules/sql.js'));
  const SQL = await initSqlJs();
  const db = new SQL.Database(fs.readFileSync(path.join(ROOT, 'erp', 'ad_seed.db')));
  const q = (sql, p) => { const r = db.exec(sql, p || []); if (!r.length) return []; return r[0].values.map(v => { const o = {}; r[0].columns.forEach((c, i) => { o[c.toLowerCase()] = v[i]; }); return o; }); };
  const REQ_UU = uuid(), RID = 990101;
  db.run("INSERT INTO r_request (r_request_id, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, r_requesttype_id, r_status_id, summary, confidentialtype, priority, r_request_uu) VALUES (?,11,0,'Y','2026-11-29 08:00:00',100,'2026-11-29 08:00:00',100,100,100,'WO44 clash thread','C','5',?)", [RID, REQ_UU]);
  let makeCalls = 0;
  const makeOps = (id, ch, o) => { makeCalls++; return RC.requestOps(q, id, ch, { actor: 100, clientId: 11, orgId: 0, update_uu: o && o.update_uu, now: '2026-11-29 09:00:00' }); };
  const LOGIN = { actor: 100, clientId: 11, orgId: 0, roleId: 102 };
  const base = (o) => Object.assign({ reqUU: REQ_UU, login: LOGIN, localRequest: { id: RID }, note: 'Pipe moved 2 m, ready to check', files: [], updateUU: uuid(), makeOps }, o || {});
  const upd = (r) => r.ops.filter(o => o.op_type === 'CRUD_CREATE' && o.table === 'r_requestupdate');
  const reqc = (r) => r.ops.filter(o => o.op_type === 'CRUD_CREATE' && o.table === 'r_request');

  // N1
  const u1 = uuid(), r1 = CR.buildReplyOps(base({ updateUU: u1 }));
  out.N1 = r1.ok && r1.thread === 'found' && upd(r1).length === 1 && reqc(r1).length === 0 && upd(r1)[0].fields.result === 'Pipe moved 2 m, ready to check' && upd(r1)[0].fields.r_requestupdate_uu === u1 && upd(r1)[0].fields.r_request_id === RID;
  out.N1d = 'ops=' + (r1.ops || []).map(o => o.op_type + ':' + o.table).join(',') + ' updates=' + upd(r1).length + ' requests_created=' + reqc(r1).length;
  // N2
  const u2 = uuid(), r2 = CR.buildReplyOps(base({ updateUU: u2, note: 'second answer' }));
  const allUpd = upd(r1).concat(upd(r2)), allReq = reqc(r1).concat(reqc(r2));
  out.N2 = r2.ok && upd(r2).length === 1 && upd(r2)[0].fields.r_requestupdate_uu === u2 && u1 !== u2 && allUpd.length === 2 && allReq.length === 0 && upd(r2)[0].fields.result === 'second answer';
  out.N2d = 'updates over two replies=' + allUpd.length + ' requests_created=' + allReq.length;
  // N3
  const m0 = makeCalls, r3 = CR.buildReplyOps(base({ login: null }));
  out.N3 = !r3.ok && r3.why === 'no-login' && r3.ops.length === 0 && makeCalls === m0;
  out.N3d = 'ok=' + r3.ok + ' why=' + r3.why + ' ops=' + (r3.ops || []).length + ' op_maker_calls=' + (makeCalls - m0);
  // N4
  const blobs = [[1, 'image/jpeg', 'a.jpg'], [1500, 'image/jpeg', 'reply_photo_x.jpg'], [70000, 'audio/webm', 'reply_voice_y.webm'], [33, 'application/pdf', 'plan.pdf']].map(([n, t, nm]) => ({ n, t, nm, bytes: new Uint8Array(nodeCrypto.randomBytes(n)) }));
  const metas = []; for (const b of blobs) metas.push(await CR.fileMeta(b.nm, b.t, b.bytes));
  const lenHash = blobs.every((b, i) => metas[i].bytes_len === b.n && metas[i].sha256 === sha(Buffer.from(b.bytes)));
  const want = blobs.map(b => (/^image/.test(b.t) ? 'photo' : /^audio/.test(b.t) ? 'voice' : 'file') + ': ' + b.nm + ' (' + b.n + ' B, sha256 ' + sha(Buffer.from(b.bytes)).slice(0, 12) + ')');
  const r4 = CR.buildReplyOps(base({ files: metas })), r4b = CR.buildReplyOps(base({ note: '', files: metas.slice(0, 2) }));
  out.N4 = lenHash && r4.ok && r4.lines.join('|') === want.join('|') && upd(r4)[0].fields.result === ['Pipe moved 2 m, ready to check'].concat(want).join('\n') && r4b.ok && upd(r4b)[0].fields.result === want.slice(0, 2).join('\n');
  out.N4d = 'len+hash=' + lenHash + ' lines=' + JSON.stringify(r4.lines || null) + ' files-only text=' + JSON.stringify(upd(r4b)[0] && upd(r4b)[0].fields.result);
  // N5
  const m1 = makeCalls, r5 = CR.buildReplyOps(base({ localRequest: null }));
  out.N5 = !r5.ok && r5.why === 'thread-absent' && r5.msg === 'This Request has not reached this device yet. Open the ERP and sync, then reply.' && r5.ops.length === 0 && makeCalls === m1;
  out.N5d = 'ok=' + r5.ok + ' why=' + r5.why + ' msg="' + r5.msg + '" ops=' + (r5.ops || []).length + ' op_maker_calls=' + (makeCalls - m1);
  // N6
  const r6a = CR.buildReplyOps(base({ note: '   ', files: [] })), r6b = CR.buildReplyOps(base({ reqUU: 'not-a-uuid' })), r6c = CR.buildReplyOps(base({ reqUU: null }));
  out.N6 = !r6a.ok && r6a.why === 'empty' && !r6b.ok && r6b.why === 'no-request' && !r6c.ok && r6c.why === 'no-request';
  out.N6d = r6a.why + ' / ' + r6b.why + ' / ' + r6c.why;
  // N7
  const r7 = CR.buildReplyOps(base({ makeOps: () => ({ ok: false, error: 'no such request in base+tip' }) }));
  out.N7 = !r7.ok && /^ops: no such request/.test(r7.why) && r7.ops.length === 0;
  out.N7d = r7.why;
  // N10 (WO-46) the clash line: the Update text STARTS with `clash: <pair text> · <storey>` when the Reply is made on a clash view; none when it is not; a clash alone is not something to send
  const CL = { pair: 'Plumbing vs Structural', storey: 'Level 2' }, r10 = CR.buildReplyOps(base({ clash: CL })), r10b = CR.buildReplyOps(base({ clash: CL, note: '', files: metas.slice(0, 1) })), r10c = CR.buildReplyOps(base({ clash: CL, note: '', files: [] })), r10d = CR.buildReplyOps(base({ clash: { pair: 'Plumbing vs Structural', storey: '' } })), r10e = CR.buildReplyOps(base());
  const t10 = upd(r10)[0] && upd(r10)[0].fields.result;
  out.N10 = r10.ok && t10 === 'clash: Plumbing vs Structural \u00B7 Level 2\nPipe moved 2 m, ready to check' && r10b.ok && upd(r10b)[0].fields.result === 'clash: Plumbing vs Structural \u00B7 Level 2\n' + want[0] && !r10c.ok && r10c.why === 'empty' &&
    r10d.ok && upd(r10d)[0].fields.result === 'clash: Plumbing vs Structural\nPipe moved 2 m, ready to check' && r10e.ok && upd(r10e)[0].fields.result === 'Pipe moved 2 m, ready to check';
  out.N10d = 'with clash=' + JSON.stringify(t10) + ' | files-only=' + JSON.stringify(upd(r10b)[0] && upd(r10b)[0].fields.result) + ' | clash alone -> ' + r10c.why + ' | no storey=' + JSON.stringify(upd(r10d)[0] && upd(r10d)[0].fields.result) + ' | no clash=' + JSON.stringify(upd(r10e)[0] && upd(r10e)[0].fields.result);
  return out;
}

(async () => {
  S('§W-CLASH-REPLY START ' + new Date().toISOString().slice(0, 10));
  S('\n── PART 1: node ──');
  const CR = load(SRC), N = await nodeCases(CR, 'green');
  const NAMES = { N1: 'N1 a Request found here -> exactly ONE Update, no new Request, text = the note', N2: 'N2 a second Reply -> a second Update (2 over two replies, 0 Requests created)', N3: 'N3 no ERP login -> nothing built, the op maker never called',
    N4: 'N4 files: length + SHA-256 are the bytes\' own, lines photo|voice|file, text = note + lines, files-only works', N5: 'N5 the Request is not here -> the plain line, nothing built', N6: 'N6 empty / no Request in the link -> refused, named', N7: 'N7 the op maker\'s refusal is carried', N10: 'N10 (WO-46) the Update text starts with `clash: <pair> \u00B7 <storey>` on a clash view, none otherwise, a clash alone is still empty' };
  Object.keys(NAMES).forEach(k => check(NAMES[k], N[k], N[k + 'd']));
  // N8 the words
  const KEYS = ['ui_reply', 'ui_reply_note', 'ui_reply_photo', 'ui_reply_usephoto', 'ui_reply_voice', 'ui_reply_stop', 'ui_reply_send', 'ui_reply_nothing', 'ui_reply_notfound', 'ui_reply_saved', 'ui_reply_files_sent', 'ui_reply_files_queued', 'ui_reply_err'];
  const LOC = fs.readdirSync(path.join(ROOT, 'viewer', 'i18n')).filter(f => /^[a-z]{2}_[A-Z]{2}\.json$/.test(f));
  const miss = []; LOC.forEach(f => { const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer', 'i18n', f), 'utf8')), d = j.messages || j.labels || j; KEYS.forEach(k => { if (!d[k] || typeof d[k] !== 'string') miss.push(f + ':' + k); }); });
  const enOk = KEYS.every(k => CR.DEFAULT_MSG[k]) && Object.keys(CR.DEFAULT_MSG).length === KEYS.length;
  check('N8 the words: ' + KEYS.length + ' keys in the English table and in every locale pack (' + LOC.length + ' packs)', enOk && !miss.length && LOC.length >= 14, 'missing=' + JSON.stringify(miss.slice(0, 5)));
  // N9 wiring
  const mods = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer', 'modules.json'), 'utf8')), M = mods.modules || mods, html = fs.readFileSync(path.join(ROOT, 'viewer', 'viewer.html'), 'utf8'), mainJs = fs.readFileSync(path.join(ROOT, 'viewer', 'main.js'), 'utf8');
  const me = M['viewer/clash_reply.js'], ma = M['erp/ad_attachment.js'];
  check('N9 wiring: clash_reply.js and ad_attachment.js are lazy (not a boot tag, not phone:false), one APP.lazy(\'reply\') row, no tag in the page', !!me && me.load === 'lazy' && me.phone !== false && !!ma && ma.load === 'lazy' && ma.phone !== false &&
    !/<script[^>]+(clash_reply|ad_attachment)\.js/.test(html) && /reply:\s*\{\s*src:\s*\['clash_reply\.js\?v=[0-9a-f]{8}',\s*'\.\.\/erp\/ad_attachment\.js\?v=[0-9a-f]{8}'\]/.test(mainJs), JSON.stringify({ cr: me && me.load, at: ma && ma.load }));
  // red controls (node)
  S('\n── RED CONTROLS (node) ──');
  const RN1 = await nodeCases(load(mutate(SRC, "if (!ctx.login) return { ok: false, why: 'no-login', ops: [] };", '')), 'R1'), r1d = !RN1.N3;
  S('§W-CLASH-REPLY RED R1 the login check removed -> N3 ' + (r1d ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + RN1.N3d);
  const RN2 = await nodeCases(load(mutate(SRC, "if (!ctx.localRequest || ctx.localRequest.id == null) return", "if (false) return")), 'R2').catch(e => ({ N5: false, N5d: 'threw: ' + e.message })), r2d = !RN2.N5;
  S('§W-CLASH-REPLY RED R2 the thread-absent refusal removed -> N5 ' + (r2d ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + RN2.N5d);
  const RN3 = await nodeCases(load(mutate(SRC, "_s(f.sha256).slice(0, 12)", "_s(f.sha256).slice(0, 11)")), 'R3'), r3d = !RN3.N4;
  S('§W-CLASH-REPLY RED R3 the hash cut short -> N4 ' + (r3d ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + RN3.N4d.slice(0, 120));
  const RN5 = await nodeCases(load(mutate(SRC, "[clashLine(ctx.clash), note]", "[note]")), 'R5'), r5d = !RN5.N10;
  S('§W-CLASH-REPLY RED R5 the clash line left out of the Update text -> N10 ' + (r5d ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + RN5.N10d.slice(0, 120));
  let reds = [r1d, r2d, r3d, r5d], redsTotal = 5;

  if (process.env.WCR_NODE_ONLY) {
    const ok = fails === 0 && reds.every(Boolean);
    S('§W-CLASH-REPLY checks=' + checks + ' fail=' + fails + ' reds=' + reds.filter(Boolean).length + '/4 detected (browser red R4 not run) population=node verdict=' + (fails ? 'FAIL' : ok ? 'PASS(part=node)' : 'INCONCLUSIVE'));
    done(); process.exit(fails || !ok ? 1 : 0);
  }

  // ───────────────────────────────────────────── PART 2: headless phone on Duplex ─────────────────────────────────────────────
  const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
  const initSqlJs = require(process.env.SQLJS || (os.homedir() + '/bim-ootb/node_modules/sql.js'));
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
  const PHONE = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36' };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function open(ctx, hash, flag) {   // flag === false: the WO-49 switch is OFF (no query); otherwise ON (?clashrequest=1)
    const page = await ctx.newPage(), cons = [], reqs = [], errs = [];
    page.on('console', m => cons.push(m.text())); page.on('request', r => reqs.push(r.url())); page.on('pageerror', e => errs.push(String(e.message).slice(0, 200))); page.on('dialog', d => d.dismiss().catch(() => {}));
    await page.goto(base + '/viewer/viewer.html?db=buildings/Duplex_extracted.db' + (flag === false ? '' : '&clashrequest=1') + (hash || ''), { waitUntil: 'domcontentloaded' });
    let ready = false;
    for (let i = 0; i < 150 && !ready; i++) { await page.waitForTimeout(1000);
      ready = await page.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length && APP.streaming === false && window._mainPillActions && window._mainPillActions.length && APP.sheets && APP.lazy)).catch(() => false); }
    if (ready) await page.waitForTimeout(1500);
    return { page, cons, reqs, errs, ready };
  }
  const waitLine = async (cons, re, ms, from) => { for (let i = 0; i < (ms || 20000) / 200; i++) { const l = cons.slice(from || 0).find(t => re.test(t)); if (l) return l; await sleep(200); } return null; };

  // two real elements of Duplex that have positions (the link's pair; the clash view needs only that both exist)
  const SQLJ = await initSqlJs(), ddb = new SQLJ.Database(fs.readFileSync(path.join(ROOT, 'buildings', 'Duplex_extracted.db')));
  const g = (cls) => ddb.exec("SELECT m.guid, m.storey FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = '" + cls + "' ORDER BY m.guid LIMIT 1")[0].values[0];
  const gA = g('IfcDoor'), gB = g('IfcWall'), UU = uuid();
  // the clash line the Update must start with, derived HERE from the model file (not from the viewer's code): `clash: <discipline A> vs <discipline B> · <storey of A>`
  // read from the file THE PAGE loads (viewer/buildings/ is what `?db=buildings/...` resolves to on this server); two Duplex copies can differ on a machine
  const PAGEDB = [path.join(ROOT, 'viewer', 'buildings', 'Duplex_extracted.db'), path.join(ROOT, 'buildings', 'Duplex_extracted.db')].filter(f => fs.existsSync(f))[0], pdb = new SQLJ.Database(fs.readFileSync(PAGEDB));
  const disc = (guid) => pdb.exec("SELECT discipline FROM elements_meta WHERE guid = '" + guid + "'")[0].values[0][0], stor = (guid) => (pdb.exec("SELECT storey FROM elements_meta WHERE guid = '" + guid + "'")[0].values[0][0]) || '';
  const CLASHLINE = 'clash: ' + disc(gA[0]) + ' vs ' + disc(gB[0]) + (stor(gA[0]) ? ' \u00B7 ' + stor(gA[0]) : '');
  S('§W-CLASH-REPLY EXPECT the Update text starts with ' + JSON.stringify(CLASHLINE) + ' (read from ' + path.relative(ROOT, PAGEDB) + ')');
  const LINK = '#clash=' + gA[0] + '~' + gB[0] + '&st=' + encodeURIComponent(gA[1] || '') + '&tol=25&req=' + UU;
  S('\n── PART 2: the landing ' + LINK.slice(0, 40) + '…&req=' + UU.slice(0, 8) + ' ──');
  const ctx = await browser.newContext(PHONE);
  const P = await open(ctx, LINK);
  if (!P.ready) { S('§W-CLASH-REPLY ABORT model never ready ' + P.errs.join(' | ')); done(); await browser.close(); server.close(); process.exit(1); }
  await waitLine(P.cons, /^§CLASH_DEEPLINK /, 40000); await sleep(2500);
  const hp = P.cons.find(t => /^§HASH_PARSE /.test(t));
  const btn = await P.page.evaluate(() => { const b = document.getElementById('clash-reply-btn'), gb = document.getElementById('clash-gothere-btn'); if (!b) return null; const r = b.getBoundingClientRect(), gr = gb ? gb.getBoundingClientRect() : null, cx = r.left + r.width / 2, cy = r.top + r.height / 2, top = document.elementFromPoint(cx, cy);
    return { shown: b.offsetWidth > 0 && getComputedStyle(b).display !== 'none', l: r.left, t: r.top, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, onTop: top === b || b.contains(top), text: b.textContent, gl: gr && gr.left, gr: gr && gr.right, gt: gr && gr.top, req: APP._clashReq }; });
  const beside = !!btn && btn.gr != null && btn.l >= btn.gr && Math.abs(btn.t - btn.gt) < 2;
  const h1 = check('H1a the link\'s req is kept (§HASH_PARSE req=' + UU.slice(0, 8) + ') and Reply is shown beside Go there, inside the viewport, nothing on top, >= 44 px', !!btn && btn.shown && btn.req === UU && /req=/.test(hp || '') && (hp || '').indexOf('req=' + UU.slice(0, 8)) > 0 && beside && btn.l >= 0 && btn.l + btn.w <= btn.vw && btn.t >= 0 && btn.t + btn.h <= btn.vh && btn.onTop && btn.h >= 44, JSON.stringify(btn) + ' ' + hp);
  const bootReq = P.reqs.filter(u => /\/(clash_reply|ad_attachment|request_ledger|ledger_core)\.js/.test(u));
  check('H1b before Reply is pressed none of clash_reply.js / ad_attachment.js / the ledger is requested (requests=' + P.reqs.length + ')', bootReq.length === 0, JSON.stringify(bootReq));
  // press Reply
  await P.page.evaluate(() => document.getElementById('clash-reply-btn').click());
  await waitLine(P.cons, /^§CLASH_REPLY_READY/, 30000); await sleep(800);
  const sheet = await P.page.evaluate(() => { const p = document.getElementById('clash-reply-panel'); if (!p) return null; const r = p.getBoundingClientRect(); return { shown: p.offsetWidth > 0, pop: p.matches(':popover-open'), bottom: Math.round(r.bottom), H: innerHeight, note: !!p.querySelector('#clash-reply-note'), photo: !!p.querySelector('#clash-reply-photo'), send: !!p.querySelector('#clash-reply-send'), voice: !!p.querySelector('#clash-reply-voice'), hasMR: typeof MediaRecorder === 'function' }; });
  const lz = P.cons.find(t => /^§LAZY name=reply /.test(t));
  const afterReq = P.reqs.filter(u => /\/(clash_reply|ad_attachment)\.js/.test(u)), ledgerEarly = P.reqs.filter(u => /\/(request_ledger|ledger_core)\.js/.test(u));
  check('H1c pressing Reply opens ONE sheet (top layer on a phone) with note, Photo, Send' + (sheet && sheet.hasMR ? ', Voice' : '') + '; the reply row loads 2 files, the ledger is still not requested', !!sheet && sheet.shown && sheet.pop && sheet.note && sheet.photo && sheet.send && sheet.voice === sheet.hasMR && /ok=true/.test(lz || '') && /fetched=2/.test(lz || '') && afterReq.length === 2 && ledgerEarly.length === 0, JSON.stringify(sheet) + ' ' + lz);
  const send = async (note) => { const c0 = P.cons.length; await P.page.evaluate((t) => { document.getElementById('clash-reply-note').value = t; document.getElementById('clash-reply-send').click(); }, note);
    const l = await waitLine(P.cons, /^§CLASH_REPLY(_REFUSED)? /, 60000, c0); await sleep(500); const st = await P.page.evaluate(() => (document.getElementById('clash-reply-status') || {}).textContent); return { line: l, status: st, from: c0 }; };
  const rd = (uu) => P.page.evaluate(async (uu) => { const RL = await APP.requestLedger(); await RL.who(); const rq = RL.rows('SELECT r_request_id AS id FROM r_request WHERE r_request_uu = ?', [uu]);   // who() re-reads the ledger: a write made on the ERP page is in IndexedDB, not in this page's copy
    const up = rq.length ? RL.rows('SELECT result, r_requestupdate_uu AS uu, createdby FROM r_requestupdate WHERE r_request_id = ? ORDER BY ABS(r_requestupdate_id)', [rq[0].id]) : [];
    return { requests: rq.length, updates: up, total_requests: RL.rows('SELECT COUNT(*) AS n FROM r_request', [])[0].n, total_updates: RL.rows('SELECT COUNT(*) AS n FROM r_requestupdate', [])[0].n }; }, uu);

  // H2 no login
  await P.page.evaluate(() => APP.lazy('missionproc').then(() => APP.requestLedger()));
  const t0 = await rd(UU);
  const s2 = await send('H2 note with no ERP login');
  const t2 = await rd(UU);
  check('H2 no ERP login on this browser: Send is refused with the ledger\'s own sign-in line, nothing written', /^§CLASH_REPLY_REFUSED why=Sign in to the ERP on this device first/.test(s2.line || '') && /^Sign in to the ERP on this device first/.test(s2.status || '') && t2.total_updates === t0.total_updates && t2.total_requests === t0.total_requests,
    (s2.line || 'no line') + ' | updates ' + t0.total_updates + '->' + t2.total_updates + ' requests ' + t0.total_requests + '->' + t2.total_requests);

  // H3 login + the Request, made on a REAL ERP page (the way the people who make these Requests do)
  const E = await ctx.newPage(); E.on('dialog', d => d.dismiss().catch(() => {}));
  await E.goto(base + '/erp/idempiere.html?login=GardenAdmin&window=232', { waitUntil: 'load' });
  await E.waitForFunction(() => document.querySelector('#idmp-toolbar button[data-tb="new"]') && window.IdmpGridTab && window.__crud, null, { timeout: 90000 }); await sleep(1500);
  const made = await E.evaluate(async (uu) => {
    const A = window.__crud, sd = A.withModelTrx(q => { const t = q("SELECT t.r_requesttype_id AS t, t.r_statuscategory_id AS c FROM r_requesttype t WHERE t.isactive='Y' ORDER BY t.r_requesttype_id LIMIT 1", [])[0]; const st = q("SELECT r_status_id AS s FROM r_status WHERE r_statuscategory_id=? AND isactive='Y' AND isopen='Y' ORDER BY seqno, r_status_id", [t.c]); return { type: t.t, status: st[0].s }; });
    const f = { documentno: 'WO44-1', r_requesttype_id: sd.type, r_status_id: sd.status, priority: '5', priorityuser: '5', duetype: '5', summary: 'WO44 clash thread (the office opened it)', confidentialtype: 'C', confidentialtypeentry: 'C', isescalated: 'N', isselfservice: 'N', salesrep_id: 100, processed: 'N', isinvoiced: 'N', requestamt: 0, startdate: '2026-11-29 08:00:00', r_request_uu: uu };
    const r = await new Promise(res => A.applyOpGroup([{ op_type: 'CRUD_CREATE', table: 'r_request', id: null, fields: f, cas: null, stdDefaults: { actor: window.APP.actor, clientId: window.APP.clientId, orgId: 0 } }], res));
    return { committed: !!(r && r.committed), reason: r && r.reason, actor: window.APP.actor, row: A.withModelTrx(q => q('SELECT r_request_id AS id FROM r_request WHERE r_request_uu = ?', [uu])[0] || null) }; }, UU);
  await E.close();
  S('§W-CLASH-REPLY FIXTURE the office\'s Request made on a real ERP page: ' + JSON.stringify(made));
  if (!made.committed || !made.row) { check('H3 fixture: the Request exists in the ledger', false, JSON.stringify(made)); }
  const t3a = await rd(UU), N3 = 'H3 note: Pipe moved 2 m, ready to check';
  const s3 = await send(N3);
  const t3 = await rd(UU);
  check('H3 a note -> ONE Update on that Request (text = the note), still ONE Request with that UU, the request total unchanged, §CLASH_REPLY logged', t3a.requests === 1 && t3.requests === 1 && t3.updates.length === t3a.updates.length + 1 && t3.updates[t3.updates.length - 1].result === CLASHLINE + '\n' + N3 &&
    t3.total_requests === t3a.total_requests && /^§CLASH_REPLY request=/.test(s3.line || '') && (s3.line || '').indexOf('§CLASH_REPLY request=' + UU.slice(0, 8) + ' thread=found note_chars=' + N3.length + ' photo=none voice=none update=1 team=no-files') === 0 && /^Saved to the Request on this device\.$/.test(s3.status || ''),
    (s3.line || 'no line') + ' | updates ' + t3a.updates.length + '->' + t3.updates.length + ' requests ' + t3a.total_requests + '->' + t3.total_requests + ' status="' + s3.status + '"');
  // H4 second
  const N4 = 'H4 second answer';
  const s4 = await send(N4), t4 = await rd(UU);
  check('H4 a second Reply -> a second Update, the first untouched, still ONE Request', t4.requests === 1 && t4.updates.length === t3.updates.length + 1 && t4.updates[t4.updates.length - 1].result === CLASHLINE + '\n' + N4 && t4.updates[t3.updates.length - 1].result === CLASHLINE + '\n' + N3 && t4.updates[t3.updates.length - 1].uu === t3.updates[t3.updates.length - 1].uu &&
    t4.updates[t4.updates.length - 1].uu !== t3.updates[t3.updates.length - 1].uu && t4.total_requests === t3.total_requests, (s4.line || 'no line') + ' | updates ' + t3.updates.length + '->' + t4.updates.length);
  // H5 a photo-typed file of known bytes (a headless browser has no camera: the file enters through the same function Photo / Voice call after a capture)
  const bytes = nodeCrypto.randomBytes(1500), NAME = 'reply_photo_witness.jpg', B64 = bytes.toString('base64'), H64 = sha(bytes);
  await P.page.evaluate(async ([b64, name]) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); await APP.addClashReplyFile(new Blob([u], { type: 'image/jpeg' }), name); }, [B64, NAME]);
  const listed = await P.page.evaluate(() => (document.getElementById('clash-reply-files') || {}).textContent);
  const N5 = 'H5 with a photo';
  const s5 = await send(N5), t5 = await rd(UU);
  const lineWant = 'photo: ' + NAME + ' (1500 B, sha256 ' + H64.slice(0, 12) + ')', lastU = t5.updates[t5.updates.length - 1];
  const att = await P.page.evaluate(async ([uu, sha]) => { const RL = await APP.requestLedger(); const r = RL.rows('SELECT title, binarydata, record_uu FROM ad_attachment WHERE record_uu = ?', [uu])[0] || null; if (!r) return { row: null };
    let idx = null; try { idx = JSON.parse(atob(String(r.binarydata))); } catch (e) { idx = { err: e.message }; }
    let back = null; try { const f = await window.FileStore.get(sha, 'x'); const ab = await f.arrayBuffer(), h = await crypto.subtle.digest('SHA-256', ab); back = { len: ab.byteLength, sha: Array.from(new Uint8Array(h)).map(x => x.toString(16).padStart(2, '0')).join('') }; } catch (e) { back = { err: e.message }; }
    return { row: { title: r.title, binlen: String(r.binarydata).length }, idx, back, bin: String(r.binarydata) }; }, [UU, H64]);
  const noBytes = att.row && att.bin.indexOf(B64.slice(0, 40)) < 0 && att.bin.length < 700;
  const idxEntry = att.idx && Array.isArray(att.idx.entries) ? att.idx.entries.filter(e => e.name === NAME)[0] : null;
  check('H5a a photo-typed file of known bytes: the Update text carries `' + lineWant + '` (length and hash computed here, from the bytes), one Update more, still ONE Request, §CLASH_REPLY photo=1500 team=no-team',
    new RegExp('^' + CLASHLINE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\nH5 with a photo\\n' + lineWant.replace(/[()]/g, '\\$&')).test(lastU && lastU.result || '') && (listed || '').indexOf(lineWant) >= 0 && t5.requests === 1 && t5.updates.length === t4.updates.length + 1 && /photo=1500 voice=none update=1 team=no-team$/.test(s5.line || ''), (s5.line || 'no line') + ' text=' + JSON.stringify(lastU && lastU.result));
  check('H5b the bytes are NOT in the ledger: the Request\'s attachment row is title fs with an index only (' + (att.row ? att.row.binlen : '?') + ' chars; the file\'s base64 is absent), the index names the file with the right size and hash, and the bytes read back from the file store hash the same',
    !!att.row && att.row.title === 'fs' && !!noBytes && !!idxEntry && idxEntry.size === 1500 && idxEntry.sha256 === H64 && att.back && att.back.len === 1500 && att.back.sha === H64 && /store=ok files=1/.test(P.cons.find(t => /^§CLASH_REPLY_FILES /.test(t)) || ''), JSON.stringify({ row: att.row, idx: att.idx, back: att.back }).slice(0, 400));
  // H6 the Request is not on this device
  const t6a = await rd(UU); const OTHER = uuid();
  await P.page.evaluate((u) => { APP._clashReq = u; }, OTHER);
  const s6 = await send('H6 note for a Request that is not here'), t6 = await rd(UU), t6o = await rd(OTHER);
  check('H6 the Request is not on this device -> refused with the plain line, nothing written (no Request, no Update)', /^§CLASH_REPLY_REFUSED why=thread-absent request=/.test(s6.line || '') && s6.status === 'This Request has not reached this device yet. Open the ERP and sync, then reply.' && t6o.requests === 0 && t6.total_requests === t6a.total_requests && t6.total_updates === t6a.total_updates, (s6.line || 'no line') + ' | status="' + s6.status + '" total updates ' + t6a.total_updates + '->' + t6.total_updates);
  // H8 (WO-46) which rows the viewer's own ledger stamped `undelivered`, read from the IndexedDB the two pages share: the rows the VIEWER committed (the Replies and the attachment index) are stamped; every row the ERP PAGE committed (its login row, the office's Request) is NOT
  const st8 = await P.page.evaluate(async () => { const idb = await new Promise(r => { const q = indexedDB.open('glassbowl_kernel_ops'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); if (!idb) return null;
    const rows = await window.KernelOps.readAllOpsRecords(idb, 'ops'), stamp = await new Promise(r => { const q = idb.transaction('log', 'readonly').objectStore('log').get('undelivered'); q.onsuccess = () => r(q.result || null); q.onerror = () => r(null); }); idb.close();
    return { rows: rows.map(r => { let p = {}; try { p = JSON.parse(r.parameters); } catch (e) {} return { uu: r.op_uuid, type: r.op_type, table: String(p.table || '').toLowerCase(), undone: r.undone, uuf: p.fields && p.fields.r_request_uu || null }; }), stamp: stamp }; });
  const fixIdx = st8 ? st8.rows.findIndex(r => r.type === 'CRUD_CREATE' && r.table === 'r_request' && r.uuf === UU) : -1;
  const erpRows = fixIdx >= 0 ? st8.rows.slice(0, fixIdx + 1).filter(r => !r.undone && r.uu) : [], viewerRows = fixIdx >= 0 ? st8.rows.slice(fixIdx + 1).filter(r => !r.undone && r.uu) : [], stamped = st8 && st8.stamp && st8.stamp.rows ? st8.stamp.rows : {};
  const erpStamped = erpRows.filter(r => stamped[r.uu]), viewerUnstamped = viewerRows.filter(r => !stamped[r.uu]), extra = Object.keys(stamped).filter(u => !viewerRows.some(r => r.uu === u));
  check('H8 (WO-46) the viewer\'s ledger stamps exactly the rows IT committed (' + viewerRows.length + ': the Replies, the attachment) as undelivered and NONE of the ' + erpRows.length + ' rows the ERP page committed (its login, the office\'s Request), and no stamp names a row that is not the viewer\'s',
    fixIdx >= 0 && erpRows.length >= 1 && viewerRows.length >= 4 && erpStamped.length === 0 && viewerUnstamped.length === 0 && extra.length === 0 && viewerRows.some(r => r.table === 'r_requestupdate'),
    JSON.stringify({ fixIdx, erpRows: erpRows.length, viewerRows: viewerRows.length, erpStamped: erpStamped.length, viewerUnstamped: viewerUnstamped.length, extraStamps: extra.length, tables: Array.from(new Set(viewerRows.map(r => r.table))) }));
  check('H7 no page errors on the whole run', P.errs.length === 0, JSON.stringify(P.errs));
  const logs = P.cons.filter(t => /^§CLASH_REPLY|^§REQLEDGER_(LOGIN|COMMIT)/.test(t));
  logs.forEach(l => S('§W-CLASH-REPLY LOG ' + l));
  await ctx.close();

  // O1 (WO-49): the switch OFF - the same link lands as a link without req; no Reply, nothing of Requests loaded
  const ctxO = await browser.newContext(PHONE), O = await open(ctxO, LINK, false);
  let offPop = false;
  if (!O.ready) check('O1 the OFF landing page is ready', false, 'not ready');
  else {
    await waitLine(O.cons, /^§CLASH_DEEPLINK /, 40000); await sleep(2500);
    const hpo = O.cons.find(t => /^§HASH_PARSE /.test(t)), fo = O.cons.find(t => /^§CLASH_REQUEST_FLAG /.test(t));
    const st = await O.page.evaluate(() => { const b = document.getElementById('clash-reply-btn'), g = document.getElementById('clash-gothere-btn'); return { replyExists: !!b, replyShown: !!b && b.offsetWidth > 0, req: APP._clashReq == null ? null : APP._clashReq, goShown: !!g && g.offsetWidth > 0, openReply: typeof APP.openClashReply, on: APP.clashRequestOn() }; });
    const touched = O.reqs.filter(u => /\/(clash_reply|ad_attachment|request_ledger|ledger_core)\.js/.test(u)), lazyReply = O.cons.filter(t => /^§LAZY name=reply /.test(t));
    offPop = !!O.cons.find(t => /^§CLASH_DEEPLINK /.test(t)) && st.goShown && /#clash=/.test(LINK) && /[&]req=/.test(LINK);
    check('O1 switch OFF (default): the link WITH req lands on its clash (Go there shown) exactly as one without: §CLASH_REQUEST_FLAG on=0 source=default, §HASH_PARSE req=none, A._clashReq unset, no Reply button, A.openClashReply undefined, and none of clash_reply.js / ad_attachment.js / the ledger / the reply lazy row is requested',
      /^§CLASH_REQUEST_FLAG on=0 source=default$/.test(fo || '') && /req=none/.test(hpo || '') && st.req === null && !st.replyShown && !st.replyExists && st.openReply === 'undefined' && st.on === false && touched.length === 0 && lazyReply.length === 0 && offPop,
      JSON.stringify({ fo, hpo, st, touched, lazyReply: lazyReply.length }));
  }
  await ctxO.close();
  // R6: the gate removed from main.js on an OFF page -> the Reply appears
  MUT = { file: 'main.js', from: "APP._clashReq = (APP.clashRequestOn && APP.clashRequestOn() && /^[0-9a-f]{8}", to: "APP._clashReq = (/^[0-9a-f]{8}" };
  const ctxR5 = await browser.newContext(PHONE), R5 = await open(ctxR5, LINK, false);
  await waitLine(R5.cons, /^§CLASH_DEEPLINK /, 40000); await sleep(2500);
  const r5btn = await R5.page.evaluate(() => { const b = document.getElementById('clash-reply-btn'); return { exists: !!b, shown: !!b && b.offsetWidth > 0, req: APP._clashReq, on: APP.clashRequestOn() }; });
  const r6d = R5.ready && r5btn.on === false && r5btn.shown;
  S('§W-CLASH-REPLY RED R6 (browser) the gate removed from main.js (switch OFF) -> the Reply ' + (r6d ? "APPEARS (detected)" : "is still absent (control not detected)") + ' ' + JSON.stringify(r5btn));
  reds.push(r6d); MUT = null; await ctxR5.close();

  // R4: `req` not read from the link -> no Reply on the landing
  MUT = { file: 'main.js', from: "APP._clashReq = (APP.clashRequestOn", to: "APP._clashReq = null && (APP.clashRequestOn" };
  const ctx2 = await browser.newContext(PHONE), R = await open(ctx2, LINK);
  await waitLine(R.cons, /^§CLASH_DEEPLINK /, 40000); await sleep(2500);
  const rbtn = await R.page.evaluate(() => { const b = document.getElementById('clash-reply-btn'); return { exists: !!b, shown: !!b && b.offsetWidth > 0, req: APP._clashReq }; });
  const r4d = !rbtn.shown && R.ready;
  S('§W-CLASH-REPLY RED R4 (browser) req not read from the link -> the landing has no Reply (H1 fails) — ' + (r4d ? 'FAILS as required' : 'still shown (control not detected)') + ' ' + JSON.stringify(rbtn));
  reds.push(r4d); MUT = null; await ctx2.close();
  await browser.close(); server.close();

  const popOk = h1 && t3.updates.length >= 1 && offPop;
  const verdict = fails ? 'FAIL' : (!reds.every(Boolean) || reds.length !== 6 || !popOk ? 'INCONCLUSIVE' : 'PASS');
  S('§W-CLASH-REPLY checks=' + checks + ' fail=' + fails + ' reds=' + reds.filter(Boolean).length + '/6 ' + (reds.every(Boolean) ? 'detected' : 'NOT ALL DETECTED') + ' population=' + (popOk ? 'ok' : 'VACUOUS') + ' verdict=' + verdict + '(part=all)');
  done(); process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { S('§W-CLASH-REPLY FATAL ' + (e && e.stack || e)); done(); process.exit(1); });
