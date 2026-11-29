// ⚠ DO NOT REMOVE — WITNESS W-CLASH-REPLY (2026-11-29, bim-compiler prompts/MOBILE_PERF.md WO-44 "Reply on the clash view", condition changed by WO-50). READ viewer/tests/witness_clash_reply.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "a worker's answer lands on the SAME thread, once". WO-50: opening a clash link (switch on, ERP login on the device) finds or makes the OPENER's Request thread on this
//   device (viewer/clash_open_request.js -> A._clashThread); the Reply beside Go there writes ONE Update on that thread, into the ERP ledger on THIS device through A.requestLedger(); file bytes never go into
//   an op; no ERP login -> nothing written; no thread on this device -> refused, nothing written. (The link no longer names a Request: the `req` read and the "not reached this device" refusal are gone.)
// PART 1 — NODE (the pure buildReplyOps over the REAL request rules erp/request_changed.js requestOps, on a sql.js copy of the ERP seed with one Request in it):
//   N1 a Request found here -> exactly ONE Update (CRUD_CREATE r_requestupdate), NO new Request, the Update's text = the note, its UU = the one given
//   N2 a second Reply -> a second Update with another UU; over the two replies: 2 Updates, 0 Requests created
//   N3 no ERP login -> nothing built, the op maker is never called
//   N4 files: length and SHA-256 are those of the bytes (independent node:crypto); the line is `photo|voice|file: <name> (<n> B, sha256 <12>)`; the text = note + one line per file; a files-only reply works
//   N5 no thread on this device -> refused (why=no-request), nothing built, the op maker never called          N6 an empty reply -> refused, named
//   N7 the op maker's refusal is carried, not swallowed        N8 the words: 12 keys in the message table, English + the 14 locale packs        N9 wiring: lazy row `reply`, nothing at boot, no tag in the page
// PART 2 — HEADLESS PHONE, Duplex: land on #clash=A~B (switch on)
//   H2 a browser with NO ERP login: the landing makes no thread (why=no-login), no Reply; a direct Send is refused with the ledger's own sign-in line, nothing written
//   H1 login made through a REAL ERP page (as lib_request_fixture does), then the landing: the opener's thread is made (§CLASH_OPEN_REQUEST request=new); Reply shown beside Go there (inside the viewport, to
//      its right, nothing on top, >= 44 px); the landing loaded the `reply` row ONCE and pressing Reply fetches nothing more
//   H3 Send a note -> ONE Update on that thread (text = the clash line + the note), still ONE Request with that UU, request total unchanged, §CLASH_REPLY logged
//   H4 a second Reply -> a second Update, the first untouched     H5 a photo-typed file of known bytes -> the Update text carries its line (length + hash computed HERE); the Request's attachment row is 'fs' with
//      an index only (no bytes in the ledger row), the bytes read back from the file store hash the same; team=no-team
//   H6 no thread on this device (A._clashThread cleared) -> refused (why=no-request), nothing written       H7 no page errors
// RED CONTROLS (each must be DETECTED, else the verdict is INCONCLUSIVE): R1 the login check removed -> N3 fails   R2 the no-thread refusal removed -> N5 fails   R3 the hash cut short -> N4 fails
//   R4 (browser) the landing does not keep the thread (A._clashThread not set; served clash_open_request.js mutated) -> no Reply on the landing: H1 fails
// WO-49 (default OFF): the Reply is part of the clash -> Request showcase behind ONE switch, A.clashRequestOn() (viewer/config.js; localStorage bim_clash_request=1, or the page QUERY clashrequest=1; never the hash).
//   Every case above opens the page with ?clashrequest=1 (switch ON). Added, with the switch OFF (neither set):
//   O1  landing on #clash=A~B&req=<old uu> with an ERP login: §CLASH_REQUEST_FLAG on=0 source=default, §CLASH_OPEN_REQUEST flag=0, no thread, NO Reply button, the clash itself IS reached (Go there is there),
//       A.openClashReply undefined, and none of clash_reply.js / ad_attachment.js / the ledger / the `reply` lazy row is requested
//   RED R6 (browser) both switch checks removed (the landing's in main.js AND the button's in measure.js; served mutated) on an OFF page with a login -> the Reply button appears (detected)
// WO-51 (the GPS line, indicative proof the sender was near the site):
//   N11 node: ctx.gpsLine is the Update text's LAST line; a fix -> `GPS: <sitecam.js A._formatGps(pos)> https://maps.google.com/?q=<lat>,<lon>` (the REAL formatter, run here from viewer/sitecam.js) with the
//       accuracy; no fix -> the formatter's own `GPS: unavailable`; a GPS line alone is still an empty reply; freshness = at most 2 minutes
//   H3 the browser context has a geolocation (Playwright geolocation + permission): the Update's last line is the fix line computed HERE, §CLASH_REPLY ... gps=fix acc_m=25
//   H4 the position denied (the page's getCurrentPosition answers PERMISSION_DENIED): the last line is `GPS: unavailable`, §CLASH_REPLY ... gps=unavailable acc_m=none, the send is not blocked
//   RED R7 the GPS line left out of the Update text -> N11 fails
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
  const REQ_UU = uuid(), RID = 990101;   // the thread the landing found or made (A._clashThread)
  db.run("INSERT INTO r_request (r_request_id, ad_client_id, ad_org_id, isactive, created, createdby, updated, updatedby, r_requesttype_id, r_status_id, summary, confidentialtype, priority, r_request_uu) VALUES (?,11,0,'Y','2026-11-29 08:00:00',100,'2026-11-29 08:00:00',100,100,100,'WO44 clash thread','C','5',?)", [RID, REQ_UU]);
  let makeCalls = 0;
  const makeOps = (id, ch, o) => { makeCalls++; return RC.requestOps(q, id, ch, { actor: 100, clientId: 11, orgId: 0, update_uu: o && o.update_uu, now: '2026-11-29 09:00:00' }); };
  const LOGIN = { actor: 100, clientId: 11, orgId: 0, roleId: 102 };
  const base = (o) => Object.assign({ login: LOGIN, localRequest: { id: RID, uu: REQ_UU }, note: 'Pipe moved 2 m, ready to check', files: [], updateUU: uuid(), makeOps }, o || {});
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
  out.N5 = !r5.ok && r5.why === 'no-request' && r5.ops.length === 0 && makeCalls === m1;
  out.N5d = 'ok=' + r5.ok + ' why=' + r5.why + ' ops=' + (r5.ops || []).length + ' op_maker_calls=' + (makeCalls - m1);
  // N6
  const r6a = CR.buildReplyOps(base({ note: '   ', files: [] }));
  out.N6 = !r6a.ok && r6a.why === 'empty' && r6a.ops.length === 0;
  out.N6d = r6a.why;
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
  // N11 (WO-51) the GPS line: last, the snag share's own words (the REAL viewer/sitecam.js A._formatGps), the accuracy kept; no fix -> `GPS: unavailable`; GPS alone is not an answer
  const FG = sitecamFormatGps(), POS = { coords: { latitude: 3.139, longitude: 101.6869, accuracy: 25 }, timestamp: 1764400000000 };
  const fixLine = CR.gpsLineOf(POS, FG), noLine = CR.gpsLineOf(null, FG);
  const r11 = CR.buildReplyOps(base({ clash: CL, gpsLine: fixLine })), r11b = CR.buildReplyOps(base({ gpsLine: noLine, files: metas.slice(0, 1) })), r11c = CR.buildReplyOps(base({ note: '', files: [], gpsLine: fixLine }));
  const t11 = upd(r11)[0] && upd(r11)[0].fields.result, t11b = upd(r11b)[0] && upd(r11b)[0].fields.result;
  const fresh = CR.gpsFresh(POS, POS.timestamp + 120000) && !CR.gpsFresh(POS, POS.timestamp + 120001) && !CR.gpsFresh(null, 0) && !CR.gpsFresh({ coords: {} }, 0);
  out.N11 = fixLine === 'GPS: 3.1390\u00B0N, 101.6869\u00B0E \u00B1' + '25m https://maps.google.com/?q=3.139,101.6869' && noLine === 'GPS: unavailable' &&
    r11.ok && t11 === 'clash: Plumbing vs Structural \u00B7 Level 2\nPipe moved 2 m, ready to check\n' + fixLine && r11b.ok && t11b === 'Pipe moved 2 m, ready to check\n' + want[0] + '\nGPS: unavailable' && !r11c.ok && r11c.why === 'empty' && fresh;
  out.N11d = 'fix line=' + JSON.stringify(fixLine) + ' | no fix=' + JSON.stringify(noLine) + ' | text=' + JSON.stringify(t11) + ' | files+no fix=' + JSON.stringify(t11b) + ' | gps alone -> ' + r11c.why + ' | fresh(2 min)=' + fresh;
  return out;
}
// the Site Camera's own GPS formatter (viewer/sitecam.js A._formatGps, the ONE owner of GPS text), run here with a page that has nothing on it
function sitecamFormatGps() {
  const A = {}, noop = () => {}, doc = { querySelector: () => null, getElementById: () => null, addEventListener: noop };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'viewer', 'sitecam.js'), 'utf8') + '\nsetupSitecam(A);', { A, document: doc, console: { log() {} }, window: { addEventListener: noop }, navigator: {}, MutationObserver: function () {} });
  return A._formatGps;
}

(async () => {
  S('§W-CLASH-REPLY START ' + new Date().toISOString().slice(0, 10));
  S('\n── PART 1: node ──');
  const CR = load(SRC), N = await nodeCases(CR, 'green');
  const NAMES = { N1: 'N1 a Request found here -> exactly ONE Update, no new Request, text = the note', N2: 'N2 a second Reply -> a second Update (2 over two replies, 0 Requests created)', N3: 'N3 no ERP login -> nothing built, the op maker never called',
    N4: 'N4 files: length + SHA-256 are the bytes\' own, lines photo|voice|file, text = note + lines, files-only works', N5: 'N5 no thread on this device -> refused (no-request), nothing built', N6: 'N6 an empty reply -> refused, named', N7: 'N7 the op maker\'s refusal is carried', N10: 'N10 (WO-46) the Update text starts with `clash: <pair> \u00B7 <storey>` on a clash view, none otherwise, a clash alone is still empty',
    N11: 'N11 (WO-51) the GPS line is LAST: a fix -> the snag share\'s words + accuracy + the maps link; no fix -> `GPS: unavailable`; GPS alone is still empty; fresh = 2 minutes' };
  Object.keys(NAMES).forEach(k => check(NAMES[k], N[k], N[k + 'd']));
  // N8 the words
  const KEYS = ['ui_reply', 'ui_reply_note', 'ui_reply_photo', 'ui_reply_usephoto', 'ui_reply_voice', 'ui_reply_stop', 'ui_reply_send', 'ui_reply_nothing', 'ui_reply_saved', 'ui_reply_files_sent', 'ui_reply_files_queued', 'ui_reply_err', 'ui_reply_gps_wait'];
  const LOC = fs.readdirSync(path.join(ROOT, 'viewer', 'i18n')).filter(f => /^[a-z]{2}_[A-Z]{2}\.json$/.test(f));
  const miss = []; LOC.forEach(f => { const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer', 'i18n', f), 'utf8')), d = j.messages || j.labels || j; KEYS.forEach(k => { if (!d[k] || typeof d[k] !== 'string') miss.push(f + ':' + k); }); });
  const enOk = KEYS.every(k => CR.DEFAULT_MSG[k]) && Object.keys(CR.DEFAULT_MSG).length === KEYS.length;
  check('N8 the words: ' + KEYS.length + ' keys in the English table and in every locale pack (' + LOC.length + ' packs)', enOk && !miss.length && LOC.length >= 14, 'missing=' + JSON.stringify(miss.slice(0, 5)));
  // N9 wiring
  const mods = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer', 'modules.json'), 'utf8')), M = mods.modules || mods, html = fs.readFileSync(path.join(ROOT, 'viewer', 'viewer.html'), 'utf8'), mainJs = fs.readFileSync(path.join(ROOT, 'viewer', 'main.js'), 'utf8');
  const me = M['viewer/clash_reply.js'], ma = M['erp/ad_attachment.js'];
  check('N9 wiring: clash_reply.js and ad_attachment.js are lazy (not a boot tag, not phone:false), one APP.lazy(\'reply\') row, no tag in the page', !!me && me.load === 'lazy' && me.phone !== false && !!ma && ma.load === 'lazy' && ma.phone !== false &&
    !/<script[^>]+(clash_reply|ad_attachment)\.js/.test(html) && /reply:\s*\{\s*src:\s*\['clash_reply\.js\?v=[0-9a-f]{8}',\s*'clash_open_request\.js\?v=[0-9a-f]{8}',\s*'\.\.\/erp\/ad_attachment\.js\?v=[0-9a-f]{8}'\]/.test(mainJs), JSON.stringify({ cr: me && me.load, at: ma && ma.load }));
  // red controls (node)
  S('\n── RED CONTROLS (node) ──');
  const RN1 = await nodeCases(load(mutate(SRC, "if (!ctx.login) return { ok: false, why: 'no-login', ops: [] };", '')), 'R1'), r1d = !RN1.N3;
  S('§W-CLASH-REPLY RED R1 the login check removed -> N3 ' + (r1d ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + RN1.N3d);
  const RN2 = await nodeCases(load(mutate(SRC, "if (!ctx.localRequest || ctx.localRequest.id == null) return", "if (false) return")), 'R2').catch(e => ({ N5: false, N5d: 'threw: ' + e.message })), r2d = !RN2.N5;
  S('§W-CLASH-REPLY RED R2 the no-thread refusal removed -> N5 ' + (r2d ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + RN2.N5d);
  const RN3 = await nodeCases(load(mutate(SRC, "_s(f.sha256).slice(0, 12)", "_s(f.sha256).slice(0, 11)")), 'R3'), r3d = !RN3.N4;
  S('§W-CLASH-REPLY RED R3 the hash cut short -> N4 ' + (r3d ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + RN3.N4d.slice(0, 120));
  const RN5 = await nodeCases(load(mutate(SRC, "[clashLine(ctx.clash), note]", "[note]")), 'R5'), r5d = !RN5.N10;
  S('§W-CLASH-REPLY RED R5 the clash line left out of the Update text -> N10 ' + (r5d ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + RN5.N10d.slice(0, 120));
  const RN7 = await nodeCases(load(mutate(SRC, ".concat([_s(ctx.gpsLine)])", "")), 'R7'), r7d = !RN7.N11;
  S('§W-CLASH-REPLY RED R7 (WO-51) the GPS line left out of the Update text -> N11 ' + (r7d ? 'FAILS as required' : 'still passes (control not detected)') + ' — ' + RN7.N11d.slice(0, 160));
  let reds = [r1d, r2d, r3d, r5d, r7d], redsTotal = 5;

  if (process.env.WCR_NODE_ONLY) {
    const ok = fails === 0 && reds.every(Boolean);
    S('§W-CLASH-REPLY checks=' + checks + ' fail=' + fails + ' reds=' + reds.filter(Boolean).length + '/5 detected (browser reds R4, R6 not run) population=node verdict=' + (fails ? 'FAIL' : ok ? 'PASS(part=node)' : 'INCONCLUSIVE'));
    done(); process.exit(fails || !ok ? 1 : 0);
  }

  // ───────────────────────────────────────────── PART 2: headless phone on Duplex ─────────────────────────────────────────────
  const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
  const initSqlJs = require(process.env.SQLJS || (os.homedir() + '/bim-ootb/node_modules/sql.js'));
  const lib = require('./lib_request_fixture.js');
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
  let MUT = [];   // [{file, from, to}]: those viewer files are served mutated (red controls)
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/viewer/viewer.html';
    fs.readFile(path.join(ROOT, p), (e, buf) => {
      if (e) { res.writeHead(404); res.end('404 ' + p); return; }
      let body = buf; MUT.forEach(m => { if (p === '/viewer/' + m.file) body = Buffer.from(mutate(body.toString('utf8'), m.from, m.to)); });
      res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body);
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  const PHONE = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, serviceWorkers: 'block',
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
  const landed = async (P) => { await waitLine(P.cons, /^§CLASH_DEEPLINK /, 40000); const ol = await waitLine(P.cons, /^§CLASH_OPEN_REQUEST /, 90000); await sleep(2000); return ol; };

  // two real elements of Duplex that have positions (the link's pair; the clash view needs only that both exist)
  const SQLJ = await initSqlJs(), ddb = new SQLJ.Database(fs.readFileSync(path.join(ROOT, 'buildings', 'Duplex_extracted.db')));
  const g = (cls) => ddb.exec("SELECT m.guid, m.storey FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class = '" + cls + "' ORDER BY m.guid LIMIT 1")[0].values[0];
  const gA = g('IfcDoor'), gB = g('IfcWall');
  // the clash line the Update must start with, derived HERE from the model file (not from the viewer's code): `clash: <discipline A> vs <discipline B> · <storey of A>`
  // read from the file THE PAGE loads (viewer/buildings/ is what `?db=buildings/...` resolves to on this server); two Duplex copies can differ on a machine
  const PAGEDB = [path.join(ROOT, 'viewer', 'buildings', 'Duplex_extracted.db'), path.join(ROOT, 'buildings', 'Duplex_extracted.db')].filter(f => fs.existsSync(f))[0], pdb = new SQLJ.Database(fs.readFileSync(PAGEDB));
  const disc = (guid) => pdb.exec("SELECT discipline FROM elements_meta WHERE guid = '" + guid + "'")[0].values[0][0], stor = (guid) => (pdb.exec("SELECT storey FROM elements_meta WHERE guid = '" + guid + "'")[0].values[0][0]) || '';
  const CLASHLINE = 'clash: ' + disc(gA[0]) + ' vs ' + disc(gB[0]) + (stor(gA[0]) ? ' · ' + stor(gA[0]) : '');
  S('§W-CLASH-REPLY EXPECT the Update text starts with ' + JSON.stringify(CLASHLINE) + ' (read from ' + path.relative(ROOT, PAGEDB) + ')');
  const LINK = '#clash=' + gA[0] + '~' + gB[0] + '&st=' + encodeURIComponent(gA[1] || '') + '&tol=25';
  S('\n── PART 2: the landing ' + LINK.slice(0, 50) + '… ──');

  // H2 a browser with NO ERP login
  const ctxN = await browser.newContext(PHONE), PN = await open(ctxN, LINK);
  if (!PN.ready) { S('§W-CLASH-REPLY ABORT model never ready ' + PN.errs.join(' | ')); done(); await browser.close(); server.close(); process.exit(1); }
  const oln = await landed(PN);
  const n0 = await PN.page.evaluate(async () => { await APP.lazy('missionproc'); const RL = await APP.requestLedger(); await RL.who(); return RL.rows('SELECT COUNT(*) AS n FROM r_requestupdate', [])[0].n; });
  const sN = await PN.page.evaluate(async () => { const r = await APP.sendClashReply(); return { r, status: (document.getElementById('clash-reply-status') || {}).textContent || null, btn: !!document.getElementById('clash-reply-btn') && document.getElementById('clash-reply-btn').offsetWidth > 0 }; }).catch(e => ({ err: e.message }));
  const n1 = await PN.page.evaluate(async () => { const RL = await APP.requestLedger(); await RL.who(); return RL.rows('SELECT COUNT(*) AS n FROM r_requestupdate', [])[0].n; });
  const lineN = PN.cons.find(t => /^§CLASH_REPLY_REFUSED /.test(t)) || '';
  check('H2 no ERP login on this browser: the landing makes no thread (why=no-login), no Reply shown; a direct Send is refused with the ledger\'s own sign-in line, nothing written',
    oln === '§CLASH_OPEN_REQUEST flag=1 user=none request=none update=0 why=no-login' && sN.r && sN.r.ok === false && !sN.btn && /^§CLASH_REPLY_REFUSED why=Sign in to the ERP on this device first/.test(lineN) && n1 === n0, JSON.stringify({ oln, sN, lineN, n0, n1 }));
  await ctxN.close();

  // H1 login (a REAL ERP page), then the landing: the opener's thread
  const GEO = { latitude: 3.139, longitude: 101.6869, accuracy: 25 };   // WO-51: this phone has a position (H3); it is denied before H4
  const ctx = await browser.newContext(Object.assign({}, PHONE, { geolocation: GEO, permissions: ['geolocation'] }));
  await lib.createViaErp(ctx, base, []);
  const P = await open(ctx, LINK);
  const ol = await landed(P);
  const TH = await P.page.evaluate(() => APP._clashThread || null), UU = TH && TH.uu;
  const btn = await P.page.evaluate(() => { const b = document.getElementById('clash-reply-btn'), gb = document.getElementById('clash-gothere-btn'); if (!b) return null; const r = b.getBoundingClientRect(), gr = gb ? gb.getBoundingClientRect() : null, cx = r.left + r.width / 2, cy = r.top + r.height / 2, top = document.elementFromPoint(cx, cy);
    return { shown: b.offsetWidth > 0 && getComputedStyle(b).display !== 'none', l: r.left, t: r.top, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight, onTop: top === b || b.contains(top), text: b.textContent, gl: gr && gr.left, gr: gr && gr.right, gt: gr && gr.top }; });
  const beside = !!btn && btn.gr != null && btn.l >= btn.gr && Math.abs(btn.t - btn.gt) < 2;
  const h1 = check('H1a the landing made the opener\'s thread (§CLASH_OPEN_REQUEST request=new update=1, A._clashThread set) and Reply is shown beside Go there, inside the viewport, nothing on top, >= 44 px',
    /^§CLASH_OPEN_REQUEST flag=1 user=-?\d+ request=new update=1 why=new$/.test(ol || '') && !!UU && !!btn && btn.shown && beside && btn.l >= 0 && btn.l + btn.w <= btn.vw && btn.t >= 0 && btn.t + btn.h <= btn.vh && btn.onTop && btn.h >= 44, JSON.stringify(btn) + ' ' + ol);
  const lzLand = P.cons.filter(t => /^§LAZY name=reply /.test(t)), fetchedLand = P.reqs.filter(u => /\/(clash_reply|clash_open_request|ad_attachment)\.js/.test(u)).length;
  check('H1b the landing loaded the `reply` row ONCE (clash_reply.js, clash_open_request.js, ad_attachment.js: ' + fetchedLand + ' requests)', lzLand.length === 1 && /ok=true/.test(lzLand[0] || '') && fetchedLand === 3, JSON.stringify(lzLand));
  // press Reply
  await P.page.evaluate(() => document.getElementById('clash-reply-btn').click());
  await sleep(1500);
  const sheet = await P.page.evaluate(() => { const p = document.getElementById('clash-reply-panel'); if (!p) return null; const r = p.getBoundingClientRect(); return { shown: p.offsetWidth > 0, pop: p.matches(':popover-open'), bottom: Math.round(r.bottom), H: innerHeight, note: !!p.querySelector('#clash-reply-note'), photo: !!p.querySelector('#clash-reply-photo'), send: !!p.querySelector('#clash-reply-send'), voice: !!p.querySelector('#clash-reply-voice'), hasMR: typeof MediaRecorder === 'function' }; });
  const fetchedAfter = P.reqs.filter(u => /\/(clash_reply|clash_open_request|ad_attachment)\.js/.test(u)).length, lzAfter = P.cons.filter(t => /^§LAZY name=reply /.test(t)).length;
  check('H1c pressing Reply opens ONE sheet (top layer on a phone) with note, Photo, Send' + (sheet && sheet.hasMR ? ', Voice' : '') + '; nothing more is fetched', !!sheet && sheet.shown && sheet.pop && sheet.note && sheet.photo && sheet.send && sheet.voice === sheet.hasMR && fetchedAfter === fetchedLand && lzAfter <= 1, JSON.stringify(sheet) + ' fetched ' + fetchedLand + '->' + fetchedAfter);
  const send = async (note) => { const c0 = P.cons.length; await P.page.evaluate((t) => { document.getElementById('clash-reply-note').value = t; document.getElementById('clash-reply-send').click(); }, note);
    const l = await waitLine(P.cons, /^§CLASH_REPLY(_REFUSED)? /, 60000, c0); await sleep(500); const st = await P.page.evaluate(() => (document.getElementById('clash-reply-status') || {}).textContent); return { line: l, status: st, from: c0 }; };
  const rd = (uu) => P.page.evaluate(async (uu) => { const RL = await APP.requestLedger(); await RL.who(); const rq = RL.rows('SELECT r_request_id AS id FROM r_request WHERE r_request_uu = ?', [uu]);
    const up = rq.length ? RL.rows('SELECT result, r_requestupdate_uu AS uu, createdby FROM r_requestupdate WHERE r_request_id = ? ORDER BY ABS(r_requestupdate_id)', [rq[0].id]) : [];
    return { requests: rq.length, updates: up, total_requests: RL.rows('SELECT COUNT(*) AS n FROM r_request', [])[0].n, total_updates: RL.rows('SELECT COUNT(*) AS n FROM r_requestupdate', [])[0].n }; }, uu);

  // H3 a note
  const GPSFIX = 'GPS: ' + Math.abs(GEO.latitude).toFixed(4) + '\u00B0N, ' + Math.abs(GEO.longitude).toFixed(4) + '\u00B0E \u00B1' + GEO.accuracy + 'm https://maps.google.com/?q=' + GEO.latitude + ',' + GEO.longitude, GPSNO = 'GPS: unavailable';
  S('§W-CLASH-REPLY EXPECT the GPS line (computed here from the context\'s geolocation) ' + JSON.stringify(GPSFIX));
  const t3a = await rd(UU), N3 = 'H3 note: Pipe moved 2 m, ready to check';
  const s3 = await send(N3);
  const t3 = await rd(UU);
  check('H3 a note -> ONE Update on that thread (text = the clash line + the note + (WO-51) the GPS fix line LAST), still ONE Request with that UU, the request total unchanged, §CLASH_REPLY logged', t3a.requests === 1 && t3.requests === 1 && t3.updates.length === t3a.updates.length + 1 && t3.updates[t3.updates.length - 1].result === CLASHLINE + '\n' + N3 + '\n' + GPSFIX &&
    t3.total_requests === t3a.total_requests && (s3.line || '').indexOf('§CLASH_REPLY request=' + UU.slice(0, 8) + ' thread=found note_chars=' + N3.length + ' photo=none voice=none update=1 team=no-files gps=fix acc_m=25 ') === 0 && /^Saved to the Request on this device\.$/.test(s3.status || ''),
    (s3.line || 'no line') + ' | updates ' + t3a.updates.length + '->' + t3.updates.length + ' requests ' + t3a.total_requests + '->' + t3.total_requests + ' status="' + s3.status + '"');
  // H4 second
  const N4 = 'H4 second answer';
  // WO-51: no position now -> the line says so, the send goes on. The browser's answer is made a DENIAL here (ctx.clearPermissions() does not reach an open page's emulated position: measured, H4 still got a fix)
  await P.page.evaluate(() => { navigator.geolocation.getCurrentPosition = function (ok, err) { setTimeout(function () { err({ code: 1, message: 'denied (witness)' }); }, 10); }; });
  const s4 = await send(N4), t4 = await rd(UU);
  check('H4 a second Reply -> a second Update, the first untouched, still ONE Request; (WO-51) the position denied -> its last line is `GPS: unavailable`, gps=unavailable acc_m=none', t4.requests === 1 && t4.updates.length === t3.updates.length + 1 && t4.updates[t4.updates.length - 1].result === CLASHLINE + '\n' + N4 + '\n' + GPSNO && t4.updates[t3.updates.length - 1].result === CLASHLINE + '\n' + N3 + '\n' + GPSFIX && / gps=unavailable acc_m=none /.test(s4.line || '') && t4.updates[t3.updates.length - 1].uu === t3.updates[t3.updates.length - 1].uu &&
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
    (lastU && lastU.result) === CLASHLINE + '\nH5 with a photo\n' + lineWant + '\n' + GPSNO && (listed || '').indexOf(lineWant) >= 0 && t5.requests === 1 && t5.updates.length === t4.updates.length + 1 && /photo=1500 voice=none update=1 team=no-team gps=unavailable /.test(s5.line || ''), (s5.line || 'no line') + ' text=' + JSON.stringify(lastU && lastU.result));
  check('H5b the bytes are NOT in the ledger: the Request\'s attachment row is title fs with an index only (' + (att.row ? att.row.binlen : '?') + ' chars; the file\'s base64 is absent), the index names the file with the right size and hash, and the bytes read back from the file store hash the same',
    !!att.row && att.row.title === 'fs' && !!noBytes && !!idxEntry && idxEntry.size === 1500 && idxEntry.sha256 === H64 && att.back && att.back.len === 1500 && att.back.sha === H64 && /store=ok files=1/.test(P.cons.find(t => /^§CLASH_REPLY_FILES /.test(t)) || ''), JSON.stringify({ row: att.row, idx: att.idx, back: att.back }).slice(0, 400));
  // H6 no thread on this device
  const t6a = await rd(UU);
  await P.page.evaluate(() => { APP._clashThread = null; });
  const s6 = await send('H6 note with no thread'), t6 = await rd(UU);
  check('H6 no thread on this device (A._clashThread cleared) -> refused (why=no-request), nothing written', /^§CLASH_REPLY_REFUSED why=no-request request=none$/.test(s6.line || '') && t6.total_requests === t6a.total_requests && t6.total_updates === t6a.total_updates,
    (s6.line || 'no line') + ' | status="' + s6.status + '" total updates ' + t6a.total_updates + '->' + t6.total_updates);
  // H8 (WO-46) which rows the viewer's own ledger stamped `undelivered`, read from the IndexedDB the two pages share: every row the VIEWER committed (the opener's Request, its Updates, the attachment index)
  // is stamped; every row the ERP PAGE committed (its login row) is NOT
  const st8 = await P.page.evaluate(async () => { const idb = await new Promise(r => { const q = indexedDB.open('glassbowl_kernel_ops'); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); if (!idb) return null;
    const rows = await window.KernelOps.readAllOpsRecords(idb, 'ops'), stamp = await new Promise(r => { const q = idb.transaction('log', 'readonly').objectStore('log').get('undelivered'); q.onsuccess = () => r(q.result || null); q.onerror = () => r(null); }); idb.close();
    return { rows: rows.map(r => { let p = {}; try { p = JSON.parse(r.parameters); } catch (e) {} return { uu: r.op_uuid, type: r.op_type, table: String(p.table || '').toLowerCase(), undone: r.undone, uuf: p.fields && p.fields.r_request_uu || null }; }), stamp: stamp }; });
  const fixIdx = st8 ? st8.rows.findIndex(r => r.type === 'CRUD_CREATE' && r.table === 'r_request' && r.uuf === UU) : -1;
  const erpRows = fixIdx >= 0 ? st8.rows.slice(0, fixIdx).filter(r => !r.undone && r.uu) : [], viewerRows = fixIdx >= 0 ? st8.rows.slice(fixIdx).filter(r => !r.undone && r.uu) : [], stamped = st8 && st8.stamp && st8.stamp.rows ? st8.stamp.rows : {};
  const erpStamped = erpRows.filter(r => stamped[r.uu]), viewerUnstamped = viewerRows.filter(r => !stamped[r.uu]), extra = Object.keys(stamped).filter(u => !viewerRows.some(r => r.uu === u));
  check('H8 (WO-46) the viewer\'s ledger stamps exactly the rows IT committed (' + viewerRows.length + ': the opener\'s Request, the Updates, the attachment) as undelivered and NONE of the ' + erpRows.length + ' rows the ERP page committed (its login), and no stamp names a row that is not the viewer\'s',
    fixIdx >= 0 && erpRows.length >= 1 && viewerRows.length >= 5 && erpStamped.length === 0 && viewerUnstamped.length === 0 && extra.length === 0 && viewerRows.some(r => r.table === 'r_requestupdate'),
    JSON.stringify({ fixIdx, erpRows: erpRows.length, viewerRows: viewerRows.length, erpStamped: erpStamped.length, viewerUnstamped: viewerUnstamped.length, extraStamps: extra.length, tables: Array.from(new Set(viewerRows.map(r => r.table))) }));
  check('H7 no page errors on the whole run', P.errs.length === 0 && PN.errs.length === 0, JSON.stringify(P.errs.concat(PN.errs)));
  const logs = P.cons.filter(t => /^§CLASH_REPLY|^§CLASH_OPEN_REQUEST|^§REQLEDGER_(LOGIN|COMMIT)/.test(t));
  logs.forEach(l => S('§W-CLASH-REPLY LOG ' + l));
  await P.page.close();

  // O1 (WO-49): the switch OFF on the same device (ERP login on): an old link WITH req lands as a plain clash link; no thread, no Reply, nothing of Requests loaded
  const O = await open(ctx, LINK + '&req=' + uuid(), false);
  let offPop = false;
  if (!O.ready) check('O1 the OFF landing page is ready', false, 'not ready');
  else {
    const olo = await landed(O);
    const fo = O.cons.find(t => /^§CLASH_REQUEST_FLAG /.test(t));
    const st = await O.page.evaluate(() => { const b = document.getElementById('clash-reply-btn'), g = document.getElementById('clash-gothere-btn'); return { replyExists: !!b, replyShown: !!b && b.offsetWidth > 0, thread: APP._clashThread == null ? null : APP._clashThread, goShown: !!g && g.offsetWidth > 0, openReply: typeof APP.openClashReply, on: APP.clashRequestOn() }; });
    const touched = O.reqs.filter(u => /\/(clash_reply|clash_open_request|ad_attachment|request_ledger|ledger_core)\.js/.test(u)), lazyReply = O.cons.filter(t => /^§LAZY name=reply /.test(t));
    offPop = !!O.cons.find(t => /^§CLASH_DEEPLINK /.test(t)) && st.goShown;
    check('O1 switch OFF (default), login on: the link (with an old req) lands on its clash (Go there shown): §CLASH_REQUEST_FLAG on=0 source=default, §CLASH_OPEN_REQUEST flag=0, no thread, no Reply button, A.openClashReply undefined, and none of the reply row / ledger files requested',
      /^§CLASH_REQUEST_FLAG on=0 source=default$/.test(fo || '') && olo === '§CLASH_OPEN_REQUEST flag=0 user=none request=none update=0 why=switch-off' && st.thread === null && !st.replyShown && !st.replyExists && st.openReply === 'undefined' && st.on === false && touched.length === 0 && lazyReply.length === 0 && offPop,
      JSON.stringify({ fo, olo, st, touched, lazyReply: lazyReply.length }));
    await O.page.close();
  }
  // R6: both switch checks removed (the landing's and the button's), switch OFF, login on -> the Reply appears
  MUT = [{ file: 'main.js', from: "if (APP.clashRequestOn && APP.clashRequestOn()) APP.lazy('reply')", to: "if (true) APP.lazy('reply')" }, { file: 'measure.js', from: " || !(A.clashRequestOn && A.clashRequestOn())) { if (b) b.style.display = 'none'; return; }", to: ") { if (b) b.style.display = 'none'; return; }" }];
  const R6 = await open(ctx, LINK, false); await landed(R6);
  const r6btn = await R6.page.evaluate(() => { const b = document.getElementById('clash-reply-btn'); return { exists: !!b, shown: !!b && b.offsetWidth > 0, thread: !!APP._clashThread, on: APP.clashRequestOn() }; });
  const r6d = R6.ready && r6btn.on === false && r6btn.shown;
  S('§W-CLASH-REPLY RED R6 (browser) both switch checks removed (switch OFF) -> the Reply ' + (r6d ? 'APPEARS (detected)' : 'is still absent (control not detected)') + ' ' + JSON.stringify(r6btn));
  reds.push(r6d); MUT = []; await R6.page.close();
  // R4: the landing does not keep the thread -> no Reply on the landing
  MUT = [{ file: 'clash_open_request.js', from: 'A._clashThread = tr || { id: reqId, uu: reqUU };', to: 'void 0;' }];
  const R = await open(ctx, LINK); await landed(R);
  const rbtn = await R.page.evaluate(() => { const b = document.getElementById('clash-reply-btn'); return { exists: !!b, shown: !!b && b.offsetWidth > 0, thread: !!APP._clashThread }; });
  const r4d = !rbtn.shown && R.ready;
  S('§W-CLASH-REPLY RED R4 (browser) the landing does not keep the thread -> the landing has no Reply (H1 fails) — ' + (r4d ? 'FAILS as required' : 'still shown (control not detected)') + ' ' + JSON.stringify(rbtn));
  reds.push(r4d); MUT = []; await ctx.close();
  await browser.close(); server.close();

  const popOk = h1 && t3.updates.length >= 1 && offPop;
  const verdict = fails ? 'FAIL' : (!reds.every(Boolean) || reds.length !== 7 || !popOk ? 'INCONCLUSIVE' : 'PASS');
  S('§W-CLASH-REPLY checks=' + checks + ' fail=' + fails + ' reds=' + reds.filter(Boolean).length + '/7 ' + (reds.every(Boolean) ? 'detected' : 'NOT ALL DETECTED') + ' population=' + (popOk ? 'ok' : 'VACUOUS') + ' verdict=' + verdict + '(part=all)');
  done(); process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { S('§W-CLASH-REPLY FATAL ' + (e && e.stack || e)); done(); process.exit(1); });
