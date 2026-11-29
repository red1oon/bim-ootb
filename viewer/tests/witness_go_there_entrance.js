// ⚠ DO NOT REMOVE — WITNESS W-GO-THERE-ENTRANCE (2026-11-29, bim-compiler prompts/MOBILE_PERF.md WO-51 "the whole way in"). READ viewer/tests/witness_go_there_entrance.log AFTER EVERY RUN.
// ISSUE THIS PROVES OR DISPROVES: "a worker who opens a shared clash is shown the WHOLE way in, from the building's entrance to the clash, with the place in words beside the route; and their Reply carries
//   indicative proof they were near the site." ONE headless phone run on a model with compiled rooms and stairs (default Hospital; WGE_DB=<Name> for another), the owner's "parked, may have bugs" level of proof:
//   S   scan (a page with no link): every clash of the model through the button's own function (A.describeClashPlace) and the pure GoThere.entranceRoute over the page's room graph -> the first clash
//       whose room the graph reaches from an exterior door (population printed: how many room clashes, how many with a route)
//   E1  the #clash= landing (switch on, an ERP login, a geolocation) -> Go there -> Show the way: §GO_THERE_ROUTE from=entrance ...; the ONE drawn line starts at the graph's exit node (kind 'exit')
//       and ends room door -> clash
//   E2  the sentence stays on screen in #gothere-desc: the same text as #gothere-text, >= 16 px, inside the phone viewport, §GO_THERE_DESC shown=1 chars=<n>
//   E3  Reply Send: the Update's LAST line is the GPS line computed HERE from the context's geolocation, §CLASH_REPLY ... gps=fix acc_m=25; §STOREY_OWNER_MISMATCH printed iff the two storey owners differ
//   E4  the clash view dismissed -> the route and the box go (§GO_THERE_DESC shown=0 why=dismiss, 0 route meshes)          E5 no page errors
// Verdict INCONCLUSIVE (not PASS) when the scan finds no clash with a route: then nothing about the entrance route was judged.
// Run: node viewer/tests/witness_go_there_entrance.js      (headless, the same launch as witness_clash_reply.js; one browser)
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const BLD = process.env.WGE_DB || 'Hospital';
const log = []; let checks = 0, fails = 0;
function S(m) { log.push(m); console.log(m); }
function check(name, ok, detail) { checks++; if (!ok) fails++; S('§W-GO-THERE-ENTRANCE ' + name + ' ' + (ok ? 'PASS' : 'FAIL') + (detail ? ' — ' + detail : '')); return !!ok; }
const done = () => { fs.writeFileSync(path.join(__dirname, 'witness_go_there_entrance.log'), log.join('\n') + '\n'); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  S('§W-GO-THERE-ENTRANCE START ' + new Date().toISOString() + ' building=' + BLD);
  const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
  const lib = require('./lib_request_fixture.js');
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream' };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]); if (p === '/') p = '/viewer/viewer.html';
    fs.readFile(path.join(ROOT, p), (e, buf) => {
      if (e) { res.writeHead(404); res.end('404 ' + p); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(buf);
    });
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch();
  const GEO = { latitude: 3.139, longitude: 101.6869, accuracy: 25 };
  const PHONE = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, serviceWorkers: 'block', geolocation: GEO, permissions: ['geolocation'],
    userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36' };
  const ctx = await browser.newContext(PHONE);
  await lib.createViaErp(ctx, base, []);   // an ERP login on this device (the Reply writes into the ledger)
  async function open(hash) {
    const page = await ctx.newPage(), cons = [], errs = [];
    page.on('console', m => cons.push(m.text())); page.on('pageerror', e => errs.push(String(e.message).slice(0, 200))); page.on('dialog', d => d.dismiss().catch(() => {}));
    const t0 = Date.now();
    await page.goto(base + '/viewer/viewer.html?db=buildings/' + BLD + '_extracted.db&clashrequest=1' + (hash || ''), { waitUntil: 'domcontentloaded', timeout: 120000 });
    let ready = false;
    for (let i = 0; i < 600 && !ready; i++) { await page.waitForTimeout(1000);
      ready = await page.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length && APP.streaming === false && window._mainPillActions && window._mainPillActions.length && APP.sheets && APP.lazy)).catch(() => false); }
    if (ready) await page.waitForTimeout(1500);
    S('§W-GO-THERE-ENTRANCE LOAD ready=' + ready + ' secs=' + Math.round((Date.now() - t0) / 1000));
    return { page, cons, errs, ready };
  }
  const waitLine = async (cons, re, ms, from) => { for (let i = 0; i < (ms || 20000) / 200; i++) { const l = cons.slice(from || 0).find(t => re.test(t)); if (l) return l; await sleep(200); } return null; };

  // ── S: the scan ──
  const P0 = await open('');
  if (!P0.ready) { S('§W-GO-THERE-ENTRANCE ABORT model never ready ' + P0.errs.join(' | ')); done(); await browser.close(); server.close(); process.exit(1); }
  await P0.page.evaluate(() => window._shortcuts.c());
  for (let i = 0; i < 240 && !(await P0.page.evaluate(() => !!(APP._clashMatrixDiv && APP._clashMatrixDiv.querySelector('[data-pair]')))); i++) await P0.page.waitForTimeout(500);
  await P0.page.waitForTimeout(3000);
  const pairs = await P0.page.evaluate(() => APP._clashMatrixDiv ? [...APP._clashMatrixDiv.querySelectorAll('[data-pair]')].map(c => c.getAttribute('data-pair')) : []);
  const all = [];
  for (const pk of pairs) {
    if (!(await P0.page.evaluate(() => !!APP._clashMatrixDiv))) { await P0.page.evaluate(() => window._shortcuts.c()); await P0.page.waitForTimeout(3500); }
    await P0.page.evaluate(k => { APP._clashMatrixDiv.querySelector('[data-pair="' + k + '"]').click(); }, pk);
    for (let i = 0; i < 60; i++) { await P0.page.waitForTimeout(300); if (await P0.page.evaluate(() => !!(APP._clashListDiv && APP._clashListDiv.querySelector('[data-clash-idx]')))) break; }
    await P0.page.waitForTimeout(300);
    (await P0.page.evaluate(() => (APP._currentClashes || []).map(c => c.slice(0, 9)))).forEach((c, i) => all.push({ pair: pk, row: i, c }));
    await P0.page.evaluate(() => APP._dismissClashes(true));
  }
  S('§W-GO-THERE-ENTRANCE FIXTURE pairs=' + pairs.join(',') + ' clashes=' + all.length);
  const scan = await P0.page.evaluate(async (list) => {
    await APP.lazy('gothere');
    const out = { room: 0, door: 0, route: 0, why: {}, pick: -1, picked: null }, t0 = Date.now();
    for (let i = 0; i < list.length && Date.now() - t0 < 240000; i++) {
      const r = await APP.describeClashPlace(list[i].c); if (!r || r.level !== 'room') continue; out.room++;
      if (!r.door_guid || !(r.dist_door_m >= 1.5)) continue; out.door++;   // >= 1.5 m: the drawer drops an end marker closer than 1 m to its neighbour (§DOT_DROP)
      const er = window.GoThere.entranceRoute(window.RoomGraph, APP.getRoomGraph(), r);
      if (!er.ok) { out.why[er.why] = (out.why[er.why] || 0) + 1; continue; }
      out.route++; if (out.pick < 0) { out.pick = i; out.picked = { storey: r.storey, room: r.room, door: r.door, entrance: er.entrance_door, storeys: er.storey_from + '->' + er.storey_to, rooms_on_route: er.rooms_on_route, length_m: +er.length_m.toFixed(1) }; }
    }
    out.scanned_ms = Date.now() - t0; return out;
  }, all);
  S('§W-GO-THERE-ENTRANCE SCAN ' + JSON.stringify(scan));
  check('S the scan: clashes in a room with a door, and the room graph reaches an exterior door from at least one', scan.route > 0, 'room=' + scan.room + ' with door=' + scan.door + ' with a route=' + scan.route + ' no route ' + JSON.stringify(scan.why));
  const fe = P0.errs.slice(); await P0.page.close();
  if (scan.pick < 0) { S('§W-GO-THERE-ENTRANCE checks=' + checks + ' fail=' + fails + ' population=VACUOUS verdict=INCONCLUSIVE (no clash of ' + BLD + ' has an entrance route)'); done(); await browser.close(); server.close(); process.exit(1); }

  // ── E: the landing ──
  const L = all[scan.pick], link = '#clash=' + L.c[0] + '~' + L.c[1] + '&tol=25';
  S('\n── E: the #clash= landing, ' + BLD + ' pair ' + L.pair + ' row ' + L.row + ' (' + L.c[0] + ' x ' + L.c[1] + ') ──');
  const P = await open(link);
  await waitLine(P.cons, /^§CLASH_DEEPLINK /, 120000); const ol = await waitLine(P.cons, /^§CLASH_OPEN_REQUEST /, 120000); await sleep(2500);
  S('§W-GO-THERE-ENTRANCE LOG ' + ol);
  const c0 = P.cons.length;
  await P.page.evaluate(() => document.getElementById('clash-gothere-btn').click());
  await waitLine(P.cons, /^§GO_THERE level=/, 120000, c0); await sleep(800);
  const sheetText = await P.page.evaluate(() => (document.getElementById('gothere-text') || {}).textContent || null);
  const rs = await P.page.evaluate(() => { const b = document.getElementById('gothere-route'); if (!b) return null; b.click();
    const out = []; APP.scene.traverse(o => { if (o.userData && o.userData._routeOwner === 'gothere') out.push(o); });
    const er = APP._goThereRoute || null, g = APP.getRoomGraph(), ex = er && er.ok ? g.nodesByGuid[er.entrance_guid] : null;
    const d = document.getElementById('gothere-desc'), dr = d ? d.getBoundingClientRect() : null;
    return { lines: out.filter(o => o.type === 'Line').map(o => Array.from(o.geometry.attributes.position.array)), n: out.length, ok: !!(er && er.ok), exit: ex ? { kind: ex.kind, x: ex.cx, y: ex.cy, z: isFinite(ex.walkZ) ? ex.walkZ : ex.cz } : null,
      off: [APP.modelOffset.x, APP.modelOffset.y, APP.modelOffset.z], P: APP._goThere.point, door: [APP._goThere.door_x, APP._goThere.door_y], storey: APP._goThere.storey,
      desc: d ? { shown: getComputedStyle(d).display !== 'none', text: (d.querySelector('#gothere-desc-text') || {}).textContent, font: parseFloat(getComputedStyle(d).fontSize), l: dr.left, t: dr.top, r: dr.right, b: dr.bottom, vw: innerWidth, vh: innerHeight } : null }; });
  await waitLine(P.cons, /^§GO_THERE_DESC shown=1 /, 5000, c0);
  const rl = P.cons.slice(c0).find(t => /^§GO_THERE_ROUTE /.test(t)), dl = P.cons.slice(c0).find(t => /^§GO_THERE_DESC shown=1 /.test(t)), gl = P.cons.slice(c0).find(t => /^§GO_THERE level=/.test(t));
  S('§W-GO-THERE-ENTRANCE LOG ' + gl); S('§W-GO-THERE-ENTRANCE LOG ' + rl); S('§W-GO-THERE-ENTRANCE LOG ' + dl);
  let e1 = false, e1d = 'no route button';
  if (rs) {
    const T = (x, y, z) => [x - rs.off[0], z - rs.off[2] + 0.05, -(y - rs.off[1])], near = (a, b) => a.every((v, k) => Math.abs(v - b[k]) < 1e-4), ln = rs.lines[0] || [], k = ln.length;
    const s0 = rs.exit ? T(rs.exit.x, rs.exit.y, rs.exit.z) : null, lastXY = k >= 6 ? [[ln[k - 6] + rs.off[0], -ln[k - 4] + rs.off[1]], [ln[k - 3] + rs.off[0], -ln[k - 1] + rs.off[1]]] : null;
    const endOk = !!lastXY && Math.hypot(lastXY[0][0] - rs.door[0], lastXY[0][1] - rs.door[1]) < 1e-4 && Math.hypot(lastXY[1][0] - rs.P.x, lastXY[1][1] - rs.P.y) < 1e-4;
    e1 = rs.ok && rs.lines.length === 1 && !!s0 && rs.exit.kind === 'exit' && near(ln.slice(0, 3), s0) && endOk && /^§GO_THERE_ROUTE from=entrance entrance_door=.+ rooms_on_route=\d+ storeys=.+→.+ length_m=[\d.]+ meshes=\d+$/.test(rl || '');
    e1d = 'vertices=' + k / 3 + ' starts at the exit node=' + (!!s0 && near(ln.slice(0, 3), s0)) + ' (kind ' + (rs.exit && rs.exit.kind) + ') ends door->clash=' + endOk + ' meshes=' + rs.n;
  }
  check('E1 Show the way from the #clash= landing draws ONE route from the entrance: starts at the graph\'s exterior door, ends room door -> clash', e1, e1d + ' | ' + rl);
  const ds = rs && rs.desc;
  check('E2 the sentence stays on screen in #gothere-desc (same text as #gothere-text, >= 16 px, inside the 412x823 phone viewport), §GO_THERE_DESC shown=1 chars=<n>',
    !!ds && ds.shown && ds.text === sheetText && ds.font >= 16 && ds.l >= 0 && ds.t >= 0 && ds.r <= ds.vw && ds.b <= ds.vh && dl === '§GO_THERE_DESC shown=1 chars=' + (sheetText || '').length, JSON.stringify(ds));

  // E3 the Reply with a GPS fix
  const GPSFIX = 'GPS: ' + Math.abs(GEO.latitude).toFixed(4) + '°N, ' + Math.abs(GEO.longitude).toFixed(4) + '°E ±' + GEO.accuracy + 'm https://maps.google.com/?q=' + GEO.latitude + ',' + GEO.longitude;
  const hasReply = await P.page.evaluate(() => { const b = document.getElementById('clash-reply-btn'); return !!b && b.offsetWidth > 0; });
  let e3 = false, e3d = 'no Reply button (the landing made no thread: ' + ol + ')';
  if (hasReply) {
    await P.page.evaluate(() => document.getElementById('clash-reply-btn').click()); await sleep(1500);
    const c1 = P.cons.length, NOTE = 'WO-51 witness: at the clash';
    await P.page.evaluate((t) => { document.getElementById('clash-reply-note').value = t; document.getElementById('clash-reply-send').click(); }, NOTE);
    const line = await waitLine(P.cons, /^§CLASH_REPLY(_REFUSED)? /, 60000, c1); await sleep(500);
    const mm = P.cons.slice(c1).find(t => /^§STOREY_OWNER_MISMATCH /.test(t)) || null;
    const back = await P.page.evaluate(async () => { const RL = await APP.requestLedger(); await RL.who(); const th = APP._clashThread; const cc = APP._currentClashes[APP._currentClashViewIdx];
      const up = RL.rows('SELECT result FROM r_requestupdate WHERE r_request_id = ? ORDER BY ABS(r_requestupdate_id)', [th.id]); const st = APP.dbQuery('SELECT storey FROM elements_meta WHERE guid = ?', [cc[0]]);
      return { last: up.length ? up[up.length - 1].result : null, clashStorey: st.length ? st[0][0] : null, goStorey: APP._goThere && APP._goThere.storey }; });
    const lastLine = back.last ? back.last.split('\n').pop() : null, differ = !!(back.clashStorey && back.goStorey && String(back.clashStorey).trim() !== String(back.goStorey).trim());
    S('§W-GO-THERE-ENTRANCE LOG ' + line); if (mm) S('§W-GO-THERE-ENTRANCE LOG ' + mm);
    e3 = / gps=fix acc_m=25 /.test(line || '') && lastLine === GPSFIX && (differ ? mm === '§STOREY_OWNER_MISMATCH clash_line=' + String(back.clashStorey).trim() + ' go_there=' + String(back.goStorey).trim() : mm === null);
    e3d = 'last line=' + JSON.stringify(lastLine) + ' want ' + JSON.stringify(GPSFIX) + ' | storeys clash_line=' + back.clashStorey + ' go_there=' + back.goStorey + ' mismatch line=' + (mm || 'none');
  }
  check('E3 Reply Send with a geolocation: the Update\'s LAST line is the GPS line computed here, §CLASH_REPLY ... gps=fix acc_m=25; §STOREY_OWNER_MISMATCH iff the two storey owners differ', e3, e3d);

  // E4 the clash view dismissed
  const c2 = P.cons.length;
  await P.page.evaluate(() => { const p = document.getElementById('clash-reply-panel'); if (p) p.style.display = 'none'; APP._dismissClashes(); });
  await sleep(600);
  const after = await P.page.evaluate(() => { let n = 0; APP.scene.traverse(o => { if (o.userData && o.userData._routeOwner === 'gothere') n++; }); const d = document.getElementById('gothere-desc'); return { meshes: n, desc: d ? getComputedStyle(d).display : 'absent' }; });
  const dz = P.cons.slice(c2).find(t => /^§GO_THERE_DESC shown=0 /.test(t));
  check('E4 the clash view dismissed -> the route and the box go', after.meshes === 0 && after.desc === 'none' && /^§GO_THERE_DESC shown=0 why=dismiss meshes_cleared=[1-9]\d*$/.test(dz || ''), JSON.stringify(after) + ' ' + dz);
  check('E5 no page errors (scan page and landing page)', fe.length === 0 && P.errs.length === 0, JSON.stringify(fe.concat(P.errs)));
  await browser.close(); server.close();
  const verdict = fails ? 'FAIL' : 'PASS';
  S('§W-GO-THERE-ENTRANCE checks=' + checks + ' fail=' + fails + ' building=' + BLD + ' population=' + scan.route + '_clashes_with_route verdict=' + verdict);
  done(); process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { S('§W-GO-THERE-ENTRANCE FATAL ' + (e && e.stack || e)); done(); process.exit(1); });
