#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// ⚠ DO NOT REMOVE — W-CABLE-PHONE (bim-compiler prompts/datacentre_cabling.md §B9). READ THE LOG (viewer/tests/logs/witness_cable_phone.log); an exit code is not evidence.
// PROVES: common/cable_way.js the waypoints with their parts and metres, viewer/cable_way_view.js what a phone shows of a cable's line, viewer/navigate_engine.js walkAlong, viewer/nf_panel_search.js applyFindScope asks for it on a phone,
//   viewer/nf_trees.js showCable, viewer/picking.js a tap while a cable is shown
// ISSUE it proves or disproves: "the contractor taps his day sheet's line on his phone, and sees no more than a model: not which cable, not how long, not where it runs, not which tray he stands at".
//   K1 a followed cable's address on a phone: that cable lit along its whole way, all of it on the screen and above the card, its name, the engineer's and the walked metres said, 16 px and more
//   K2 "Walk it": from the first panel to the last through the route's own points in order, each with the name of the part the cable lies in and the metres so far; over ALL followed cables the parts are the ones the walk itself went
//      through (the walk's own list, which the file does not keep) and the metres end at the walked metres
//   K3 two fingers zoom, one finger turns, the cable stays lit, and the walk goes on from there as near as the person left it; a tap on a part names it
//   K4 a cable that was not followed says why and lights nothing; a class line, a phone without an address and a desk are as before: no card, none of the files asked for
//   K5 no followed cable = INCONCLUSIVE, never PASS
// Method: the made-up file of common/tests/cabling_fixture.js, walked and saved by the shipped modules in node; the real page on a phone's screen (390 x 844, touch), real taps and two real fingers. Read from the page's own camera, words and § lines.
// Red controls, run every time, each MUST make its own check fail: nopoints (the route's points left out: K1) · disorder (the waypoints the other way round: K2) · deaf (the pinch does not reach the camera: K3)
// CP_DB=/path: a real file, as saved or still to be walked; only counts are printed, never a name. Env: LOAD_MS · CP_WALKS
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const P = require('../../witness_kit/paths.js'), { serveBuilding } = require('../../witness_kit/serve.js'), { noDrawing } = require('../../witness_kit/no_drawing.js');
const REAL = process.env.CP_DB || '', LOGF = path.join(__dirname, 'logs', 'witness_cable_phone' + (REAL ? '_real' : '') + '.log'); fs.mkdirSync(path.dirname(LOGF), { recursive: true }); fs.writeFileSync(LOGF, '');
const say = (m) => { console.log(m); fs.appendFileSync(LOGF, m + '\n'); }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LOAD_MS = +(process.env.LOAD_MS || (REAL ? 400000 : 90000)), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cable-phone-')), PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, serviceWorkers: 'block' };
let pass = 0, fail = 0, unsure = 0;
const end = (v) => { fs.rmSync(TMP, { recursive: true, force: true }); say('§W_CABLE_PHONE pass=' + pass + ' fail=' + fail + ' unsure=' + unsure + ' verdict=' + v); process.exit(v === 'PASS' ? 0 : v === 'FAIL' ? 1 : 2); };
const m1 = (v) => v.toFixed(1) + ' m', dist = (a, b) => Math.hypot(...a.map((v, k) => v - b[k])), last = (a) => a[a.length - 1], SHOW = (t) => REAL ? '' : t, q = (db, s, p) => { const r = db.exec(s, p); return r.length ? r[0].values : []; };
const BREAKS = { nopoints: ['viewer/nf_trees.js', "A.drawRoutePoints(pts, [pts[0], pts[pts.length - 1]], { owner: 'cable' });", '', 'K1'], disorder: ['common/cable_way.js', 'return { stops: stops,', 'return { stops: stops.reverse(),', 'K2'], deaf: ['viewer/scene.js', 'TWO: THREE.TOUCH.DOLLY_PAN', 'TWO: -1', 'K3'] };

/** What the file's row asks the walk to be: its points, each place once. */
const places = (pts) => pts.filter((p, i) => !i || i === pts.length - 1 || dist(p, pts[i - 1]) >= 3e-4);
/** K2 over every followed cable, in node: [what is wrong]. The walk's own parts come from CableRoute.follow, not from the file. */
function everyWay(W, db, x) {
  const bad = []; let n = 0, stops = 0;
  x.r.forEach((r) => { if (r.why) { const w = W.of(db, r.id); if (!w || w.why !== r.why || w.stops.length) bad.push('a cable not followed has a way'); return; }
    n++; const w = W.of(db, r.id), s = w.stops, pts = places(JSON.parse(q(db, 'SELECT points FROM cable_routes WHERE run_id = ?', [r.id])[0][0])), run = x.m.runs.find((y) => y.id === r.id); stops += s.length;
    if (s.length !== pts.length || s.some((v, i) => dist([v.x, v.y, v.z], pts[i]) >= 3e-4)) bad.push('places');
    if (Math.abs(last(s).m - r.metres) > 2e-3 || s.some((v, i) => i && v.m < s[i - 1].m)) bad.push('metres');
    if (s[0].part !== run.from_guid || last(s).part !== run.to_guid) bad.push('panels');
    const once = (l) => l.filter((p, i) => p !== l[i - 1]), got = once(s.slice(1, -1).map((v) => v.part)), own = once(r.parts);      // a first or last part that is only touched, without any length in it, may be left out
    if (![own, own.slice(1), own.slice(0, -1)].some((l) => JSON.stringify(l) === JSON.stringify(got))) bad.push('parts'); });
  return { bad, n, stops };
}

/** One address in the real page. o = {find, within, desk, brk}; fn(h) judges. */
async function session(browser, file, name, o, fn) {
  const cons = [], asked = [], failed = [], srv = await serveBuilding(file, { log: () => {} }), ctx = await browser.newContext(o.desk ? { viewport: { width: 1000, height: 700 }, deviceScaleFactor: 0.34, serviceWorkers: 'block' } : PHONE), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); if (REAL) page.setDefaultTimeout(240000);
  const h = { page, cdp, cons, asked, failed, judged: 0, ok(label, v, d) { h.judged++; if (!v) failed.push(label); if (!o.brk) { if (v) pass++; else fail++; say('  ' + (v ? 'PASS ' : 'FAIL ') + label + ' [' + name + ']' + (d ? ' — ' + d : '')); } return v; } };
  page.on('console', (m) => cons.push(m.text())); page.on('request', (r) => { if (/cable_way|cable_route/.test(r.url())) asked.push(path.basename(r.url().split('?')[0])); }); page.on('pageerror', (e) => { if (!o.brk) { fail++; say('  FAIL [pageerror] ' + e.message); } });
  try {
    if (o.brk) { const B = BREAKS[o.brk], src = fs.readFileSync(P.ootb(...B[0].split('/')), 'utf8'); if (src.split(B[1]).length !== 2) { h.cannot = 'the broken text is not in ' + B[0] + ' once'; return h; } await page.route((u) => u.pathname.endsWith('/' + B[0]), (r) => { h.put = true; r.fulfill({ contentType: 'text/javascript', body: src.replace(B[1], () => B[2]) }); }); }
    await noDrawing(page); await page.goto(srv.page('viewer/viewer.html', o.find ? 'find=' + encodeURIComponent(o.find) + (o.within ? '&within=' + encodeURIComponent(o.within) : '') : ''), { waitUntil: 'domcontentloaded', timeout: 60000 });
    const until = Date.now() + LOAD_MS, there = () => o.find ? cons.some((t) => /§ZOOM-SCOPE route/.test(t)) && (o.card ? cons.some((t) => /§CABLE_WAY open=/.test(t)) : true) : false;
    while (Date.now() < until && !(there() || (!o.find && await page.evaluate(() => !!(window.APP && APP.db && APP.streaming === false && Object.keys(APP.guidMap || {}).length))))) await sleep(300);
    if (Date.now() >= until) { h.cannot = 'the page did not take the address in ' + LOAD_MS + ' ms'; return h; }
    await page.waitForFunction(() => APP.streaming === false, null, { timeout: LOAD_MS }).catch(() => {}); await sleep(REAL ? 6000 : 2500); await fn(h); if (o.brk && !h.put) h.cannot = 'the broken file was never asked for';
  } catch (e) { h.cannot = String(e && e.message).split('\n')[0]; } finally { await ctx.close(); await srv.close(); }
  return h;
}
/** What is on the screen: the card, the line in IFC metres, where its points are on the screen, what is lit. */
const look = (p, pts) => p.evaluate((pts) => { const c = document.getElementById('cable-way'), on = c && c.style.display !== 'none', r = on ? c.getBoundingClientRect() : null, off = APP.modelOffset, lines = []; APP.camera.updateMatrixWorld();
  APP.scene.traverse((m) => { if (m.userData && m.userData._routeOwner === 'cable' && m.type === 'Line') { const a = m.geometry.attributes.position, l = []; for (let i = 0; i < a.count; i++) l.push([a.getX(i) + off.x, -a.getZ(i) + off.y, a.getY(i) - 0.05 + off.z]); lines.push(l); } });
  const kids = on ? Array.from(document.getElementById('cable-way-text').children) : [];
  return { card: on, box: r && [r.left, r.top, r.right, r.bottom], text: kids.map((x) => x.textContent), font: kids.map((x) => parseFloat(getComputedStyle(x).fontSize)), wide: on ? c.scrollWidth <= c.clientWidth + 1 : null, tap: on ? document.getElementById('cable-way-tap').textContent : '', buttons: on ? Array.from(c.querySelectorAll('#cable-way-buttons button')).map((b) => [b.id, b.textContent, b.getBoundingClientRect().height]) : [],
    lines, lit: (APP.focusedGuids || []).slice(), away: APP.camera.position.distanceTo(APP.controls.target), target: APP.controls.target.toArray(), q: APP.camera.quaternion.toArray(), step: APP.navActive ? APP.navCurrentStep : -1,
    seen: (pts || []).map((q) => { const t = APP.ifc2three(...q), v = new THREE.Vector3(t.x, t.y, t.z).project(APP.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, v.z]; }) }; }, pts || null);
const tapOn = async (p, id) => { const r = await p.evaluate((i) => { const b = document.getElementById(i).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, id); await p.touchscreen.tap(r[0], r[1]); };
const steps = (h, from) => h.cons.slice(from).filter((t) => t.startsWith('§CABLE_WAY step=')).map((t) => { const m = /step=(\d+)\/(\d+) part=(\S+) m=(\S+) at=(\S+)/.exec(t); return { i: +m[1], n: +m[2], part: m[3], m: +m[4], at: m[5].split(',').map(Number) }; });
const same = (a, b) => a.length === b.length && a.every((p, i) => dist(p, b[i]) < 2e-3);
/** Fingers: paths = one list of [x, y] each, moved together. */
const fingers = async (h, paths) => { const n = paths[0].length, at = (i) => paths.map((p, id) => ({ x: p[i][0], y: p[i][1], id })); await h.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) }); for (let i = 1; i < n; i++) { await h.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) }); await sleep(40); } await h.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(900); };
const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]), hand = (h) => { const t = h.cons.filter((x) => x.startsWith('§CABLE_WAY hand=')).pop(), m = t && /away_m=(\S+?)>(\S+) turned_deg=(\S+)/.exec(t); return m ? { a: +m[1], b: +m[2], deg: +m[3] } : null; };

/** K1 to K3 on one followed cable. C = {guid, name, points, engineer, shown, stops, names} */
async function judge(h, C, brk) {
  const p = h.page, a = await look(p, C.points), top = a.box ? a.box[1] : 0;
  if (!h.ok('K1 the card stands on the screen, in its width', a.card && a.box[0] >= 0 && a.box[2] <= 390 && a.box[3] <= 844 && a.wide, a.box ? 'card ' + a.box.map(Math.round) : 'no card')) return;
  h.ok('K1 that cable is lit, along its whole way', a.lit.join() === C.guid && a.lines.length === 1 && same(a.lines[0], C.points), 'lit=' + a.lit.length + ' points=' + (a.lines[0] || []).length + ' of ' + C.points.length); if (brk === 'nopoints') return;
  h.ok('K1 all of it is on the screen, above the card', a.seen.every((s) => s[0] >= 0 && s[0] <= 390 && s[1] >= 0 && s[1] <= top && s[2] < 1), 'x ' + Math.round(Math.min(...a.seen.map((s) => s[0]))) + '..' + Math.round(Math.max(...a.seen.map((s) => s[0]))) + ' of 390, y ' + Math.round(Math.min(...a.seen.map((s) => s[1]))) + '..' + Math.round(Math.max(...a.seen.map((s) => s[1]))) + ' of ' + Math.round(top));
  h.ok('K1 its name, the walked and the engineer\'s metres are said, 16 px and more', a.text[0].startsWith(C.name + ' · ') && a.text[1].startsWith('Route ' + m1(C.shown) + '. ' + (C.engineer == null ? 'The engineer gave no length.' : 'Engineer ' + m1(C.engineer) + '.')) && a.font.every((f) => f >= 16), SHOW(a.text.slice(0, 2).join(' | ')) + ' font=' + Math.min(...a.font));
  h.ok('K2 one button, as high as a thumb', a.buttons.length === 1 && a.buttons[0][1] === 'Walk it' && a.buttons[0][2] >= 44, JSON.stringify(a.buttons));
  // the walk by itself, to its end
  let from = h.cons.length; await tapOn(p, 'cable-way-go'); const W = C.stops, until = Date.now() + 15000 + W.length * 4000; while (Date.now() < until && steps(h, from).length < W.length) await sleep(200); await sleep(800);
  const S = steps(h, from), b = await look(p);
  h.ok('K2 from panel to panel through the route\'s own points, in order', S.length === W.length && S.every((s, i) => s.i === i + 1 && dist(s.at, W[i].at) < 1e-3), 'places=' + S.length + ' of ' + W.length); if (brk === 'disorder') return;
  h.ok('K2 each place: the part, and the metres so far', S.length === W.length && S.every((s, i) => s.part === W[i].part && Math.abs(s.m - W[i].m) < 2e-3) && Math.abs(last(S).m - C.metres) < 2e-3, 'metres end at ' + last(S).m.toFixed(1) + ' of ' + C.metres.toFixed(1));
  h.ok('K2 the last place is said by its name and metres, and the cable and that part are lit', b.text[0] === last(W).name && b.text[1] === m1(C.metres) + ' of ' + m1(C.metres) + ' · place ' + W.length + ' of ' + W.length && b.lit.slice().sort().join() === [C.guid, last(W).part].sort().join() && b.lines.length === 1, SHOW(b.text.join(' | ')));
  // step by step: again, rest, one on, one back, each name read from the screen
  from = h.cons.length; await tapOn(p, 'cable-way-go'); await sleep(700); await tapOn(p, 'cable-way-next'); await sleep(900); const c = await look(p), at2 = await p.evaluate(([x, y, z]) => APP.ifc2three(x, y, z), W[1].at);
  h.ok('K2 the next place by hand: its name on the screen, the camera looks at it, and the walk rests', c.step === 1 && c.text[0] === W[1].name && c.text[1].startsWith(m1(W[1].m) + ' of ') && dist(c.target, [at2.x, at2.y, at2.z]) < 0.02 && c.buttons[1][1] === 'Go on', SHOW(c.text[0]) + ' off=' + dist(c.target, [at2.x, at2.y, at2.z]).toFixed(4) + ' m');
  // the fingers
  await fingers(h, [line([195, 300], [195, 200], 8), line([195, 340], [195, 440], 8)]); const z = hand(h), d = await look(p);
  h.ok('K3 two fingers apart: nearer, by the camera', !!z && z.b < z.a * 0.8 && Math.abs(z.a - c.away) < 0.05 && Math.abs(d.away - z.b) < 0.3, z ? z.a + ' m > ' + z.b + ' m' : 'the camera heard nothing'); if (brk === 'deaf') return;
  await fingers(h, [line([120, 300], [240, 300], 8)]); const t = hand(h), e = await look(p);
  h.ok('K3 one finger: turned, as near as before', !!t && t.deg > 5 && Math.abs(t.b - t.a) < 0.05, t ? t.deg + ' degrees, ' + t.a + ' m > ' + t.b + ' m' : 'nothing');
  h.ok('K3 the cable is lit all the while', e.lines.length === 1 && same(e.lines[0], C.points) && e.lit.includes(C.guid) && e.step === 1);
  // taps on the way where it is seen: the first solid thing under the finger is the cable or a part of its way (found by a ray of this file). Which part: on the cable, the one of the stretch nearest to the place hit, by this file's own
  // reckoning; else the part that the ray met
  const goals = await p.evaluate(([guid, top, way]) => { const ray = new THREE.Raycaster(), out = [], ms = APP.collectMeshes((o) => (o.isMesh || o.isInstancedMesh || o.isBatchedMesh) && o.visible); APP.camera.updateMatrixWorld(); const id = (q) => (q.object.isBatchedMesh && APP._batchMeta && APP._batchMeta[q.object.id] ? (APP._batchMeta[q.object.id].find((m) => m.slotId === q.batchId) || {}).guid : null) || (q.object.isInstancedMesh && APP._instanceMeta[q.object.id] ? (APP._instanceMeta[q.object.id][q.instanceId] || {}).guid : null) || q._mergedGuid || APP.guidMap[q.object.id] || (q.object.userData || {}).guid;
    for (let y = 130; y < top - 10; y += 8) for (let x = 12; x < 380; x += 8) { const e = document.elementFromPoint(x, y); if (!e || e.tagName !== 'CANVAS') continue; ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), APP.camera); const q = ray.intersectObjects(ms, false).filter((k) => !(k.object.material && k.object.material.opacity < 0.3) && !(k.object.userData || {})._isOutline); if (q.length && (id(q[0]) === guid || way.includes(id(q[0])))) out.push([x, y, q.filter((k) => k.distance - q[0].distance <= 0.5).map(id)]); } return out; }, [C.guid, e.box[1], W.map((v) => v.part)]);
  const w3 = await p.evaluate((a) => a.map((v) => { const c = APP.ifc2three(...v); return [c.x, c.y, c.z]; }), W.map((v) => v.at)), nearest = (pt) => { let b = 1e9, at = 0; w3.slice(0, -1).forEach((a, i) => { const d = w3[i + 1].map((v, k) => v - a[k]), v = pt.map((x, k) => x - a[k]), l = d.reduce((s, x) => s + x * x, 0), u = l ? Math.max(0, Math.min(1, d.reduce((s, x, k) => s + x * v[k], 0) / l)) : 0, m = dist(v, d.map((x) => x * u)); if (m < b) { b = m; at = i; } }); return W[at]; };
  let good = 0, tried = 0, wrong = ''; for (const g of [0.1, 0.5, 0.9].map((f) => goals[Math.floor(f * goals.length)]).filter(Boolean)) { tried++; from = h.cons.length; await p.touchscreen.tap(g[0], g[1]); await sleep(1100); const f = await look(p), l = h.cons.slice(from).filter((x) => x.startsWith('§CABLE_WAY tap=')).pop() || '', r = /tap=(\S+) on_way=1 at=(\S+)/.exec(l), there = r && nearest(r[2].split(',').map(Number)), s = r && (g[2].includes(C.guid) && there.part === r[1] ? there : g[2].includes(r[1]) ? W.find((v) => v.part === r[1]) : null);
    if (s && r[1] === s.part && f.tap === s.name + ' · on the way, at ' + m1(s.m) && f.lit.includes(C.guid) && f.lit.includes(s.part) && f.lines.length === 1 && !await p.evaluate(() => getComputedStyle(document.getElementById('info-panel')).display !== 'none')) good++; else wrong = SHOW(l); }
  h.ok('K3 a tap on the way names the part there, and how far along it is; the cable stays lit', tried > 0 && good === tried, good + ' of ' + tried + ' taps ' + wrong);
  from = h.cons.length; await p.touchscreen.tap(12, 128); await sleep(700); const g2 = await look(p); h.ok('K3 a tap beside everything leaves it lit', g2.card && g2.lit.includes(C.guid) && g2.lines.length === 1);
  const near = (await look(p)).away; from = h.cons.length; await tapOn(p, 'cable-way-go'); await sleep(1100); const k = await look(p), at3 = W[2] ? await p.evaluate(([x, y, z]) => APP.ifc2three(x, y, z), W[2].at) : null, S3 = steps(h, from);
  if (at3) h.ok('K3 the walk goes on from there, as near as the person left it', S3.length > 0 && S3[0].i === 3 && Math.abs(k.away - near) < 0.1, 'place ' + (S3[0] || {}).i + ', ' + near.toFixed(2) + ' m > ' + k.away.toFixed(2) + ' m');
  await tapOn(p, 'cable-way-close'); await sleep(600); const x = await look(p); h.ok('K3 closed: no card, no line, nothing lit', !x.card && !x.lines.length && !x.lit.length && x.step === -1);
}

(async () => {
  let SQL, chromium; try { SQL = await require(P.nodeModule('sql.js'))(); chromium = require(P.nodeModule('playwright')).chromium; } catch (e) { say(e.message); end('INCONCLUSIVE'); }
  const ok = (label, v, d) => { if (v) pass++; else fail++; say('  ' + (v ? 'PASS ' : 'FAIL ') + label + (d ? ' — ' + d : '')); }, M = require('../../common/cabling_model.js'), W = require('../../common/cable_way.js'); globalThis.CablingModel = M; const E = require('../../modeller/cable_elements.js');
  const db = new SQL.Database(Uint8Array.from(REAL ? fs.readFileSync(P.need(REAL)) : require('../../common/tests/cabling_fixture.js').build(SQL).bytes)), m = M.read(db), s = M.defaults(); let conf = [];
  const go = () => { const w = M.walk(m, s, conf); return { m, w, r: m.runs.map((x) => M.follow(m, w, x, s)) }; }; let x = go(); const u = M.usual(m, x.r, s); if (u && u.steady) s.end_m = u.each_end_m; if (REAL) for (let i = 0; i < 6; i++) { const c = M.crossing(m, x.w, x.r, s); if (!c) break; conf = conf.concat(c.crossings); x = go(); }      // the made-up file keeps its long way round: seven places to walk
  M.write(db, m, x.r, s, x.w); E.write(db, m, x.r, s);
  const names = {}; q(db, 'SELECT guid, element_name FROM elements_meta').forEach((r) => { names[r[0]] = r[1]; }); const all = everyWay(W, db, x);
  say('§W_CABLE_PHONE_FILE cables=' + m.runs.length + ' followed=' + all.n + ' places=' + all.stops); if (!all.n) { unsure++; say('  INCONCLUSIVE K5 no cable of this file was followed: nothing is judged'); return end('INCONCLUSIVE'); }
  ok('K2 every followed cable: its places, its parts as the walk went through them, its metres to 2 mm', !all.bad.length, all.n + ' cables, ' + all.bad.length + ' wrong ' + all.bad.slice(0, 4).join());
  const cable = (i) => { const r = x.r[i], guid = E.guidOf(r.id), w = W.of(db, r.id); return { guid, name: names[guid], points: JSON.parse(q(db, 'SELECT points FROM cable_routes WHERE run_id = ?', [r.id])[0][0]), engineer: m.runs[i].length_m, shown: r.metres + 2 * s.end_m, metres: r.metres, names, stops: w.stops.map((v) => ({ at: [v.x, v.y, v.z], part: v.part, m: v.m, name: names[v.part] || 'a part without a name' })) }; };
  const walkable = x.r.map((r, i) => i).filter((i) => !x.r[i].why && cable(i).stops.length > 4).sort((a, b) => cable(a).stops.length - cable(b).stops.length), picks = REAL ? Array.from({ length: Math.min(+(process.env.CP_WALKS || 2), walkable.length) }, (_, k, n = Math.min(+(process.env.CP_WALKS || 2), walkable.length)) => walkable[Math.floor(k * walkable.length / n / 1.5)]) : [m.runs.findIndex((r) => r.id === 'U1')];
  const not = x.r.findIndex((r) => r.why), file = path.join(TMP, 'Trays.db'), key = (i) => JSON.stringify(['CABLE:Pulling\u001f' + names[E.guidOf(m.runs[i].id)] + '\u001f']), two = m.sides.slice(0, 2).map((v) => v.part).join(','), cls = q(db, 'SELECT ifc_class FROM elements_meta WHERE guid = ?', [two.split(',')[0]])[0][0]; fs.writeFileSync(file, Buffer.from(db.export()));
  const env = Object.assign({}, process.env); delete env.DBUS_SESSION_BUS_ADDRESS; const browser = await chromium.launch({ headless: true, env, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), cannot = (n, h) => { if (h.cannot || !h.judged) { unsure++; say('  INCONCLUSIVE ' + n + ' — ' + (h.cannot || 'judged nothing')); } };
  for (const i of picks) cannot('a followed cable', await session(browser, file, 'phone, ' + cable(i).stops.length + ' places', { find: key(i), card: true }, (h) => judge(h, cable(i))));
  const WHY = { from_not_in_model: 'the panel it starts from is not in the model', to_not_in_model: 'the panel it goes to is not in the model', no_tray_near_from: 'there is no tray near the panel it starts from', no_tray_near_to: 'there is no tray near the panel it goes to', gap: 'the trays between the two panels are not joined' };
  if (not >= 0) cannot('a cable not followed', await session(browser, file, 'phone, not followed', { find: key(not), card: true }, async (h) => { const a = await look(h.page); h.ok('K4 it says why, and lights nothing', a.card && a.text[0].startsWith(names[E.guidOf(m.runs[not].id)]) && a.text[1].startsWith('Not followed: ' + WHY[x.r[not].why] + '.') && !a.lines.length && !a.buttons.length && h.cons.some((t) => /§ZOOM-SCOPE route=find kind=guids n=1 lit=0/.test(t)), SHOW(a.text[1])); }));
  cannot('a class line', await session(browser, file, 'phone, a class line', { find: cls, within: two }, async (h) => { const a = await look(h.page); h.ok('K4 a line of a class: its elements lit as before, no card, no file asked for', a.lit.slice().sort().join() === two.split(',').sort().join() && !a.card && !h.asked.length, 'lit=' + a.lit.length + ' files=' + h.asked.length); }));
  cannot('a phone without an address', await session(browser, file, 'phone, no address', {}, async (h) => { const a = await look(h.page); h.ok('K4 the page opened plain: none of the files is asked for', !a.card && !h.asked.length, 'files=' + h.asked.length); }));
  cannot('a desk', await session(browser, file, 'desk', { find: key(picks[0]), desk: true }, async (h) => { const a = await look(h.page), c = cable(picks[0]); h.ok('K4 the same address on a desk: lit and named in the bar as before, no card, no file asked for', a.lit.join() === c.guid && !a.card && !a.lines.length && !h.asked.length && await h.page.evaluate(() => document.getElementById('find-selected-text').textContent) === c.name, 'files=' + h.asked.length); }));
  if (!REAL) for (const b of Object.keys(BREAKS)) { const h = await session(browser, file, 'RED ' + b, { find: key(picks[0]), card: true, brk: b }, (h) => judge(h, cable(picks[0]), b)); if (h.cannot) cannot('RED ' + b, h); else ok('RED ' + b + ' is caught by ' + BREAKS[b][3], h.failed.some((l) => l.startsWith(BREAKS[b][3])), 'failed: ' + (h.failed.join('; ') || 'nothing')); }
  await browser.close(); end(fail ? 'FAIL' : unsure || !pass ? 'INCONCLUSIVE' : 'PASS');
})().catch((e) => { const s = String(e && e.stack || e).split('\n'); say('  ERROR ' + s[0].slice(0, 200) + ' ' + (s.find((l) => l.includes('witness_cable_phone')) || '').trim()); end('INCONCLUSIVE'); });      // two lines at most: a browser's own log may hold a real file's names
