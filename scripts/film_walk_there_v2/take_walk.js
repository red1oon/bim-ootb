// ⚠ DO NOT REMOVE — Scope: the TAKE of the film "Walk There" version 2 (prompts/FILM_NL_TALKBOX.md PART 9; copied from scripts/film_walk_there; bim-compiler prompts/HUD_GLASSES_CUES.md Step 1c/1d). READ <out>/take.log AFTER EVERY RUN — the exit code is not evidence.
//   The REAL viewer (HHS Office, the public sample) at a PHONE viewport (390x844, mobile emulation, touch), `?hud=1`, Talk. Shares scripts/film_talk_shorts/common.js (static server, software-GL headless browser, recorder, § collector, stub recogniser / speaker seam).
//   OFFLINE IS REAL (as PART 7): after the app and the voice code have loaded the context goes `setOffline(true)` + a route that aborts every non-local request; every request attempted is counted (§FILM_OFFLINE) and the film witness FAILS if any left the machine.
//   SIMULATED, and nothing else: (1) the recogniser / speaker (common.js seam), (2) the compass (a synthetic `deviceorientation` the walk module reads as a phone's), (3) THE GLASSES DEVICE: a stand-in adapter registered through the app's own seam `A.registerHudDevice`; it only LOGS the pushes it receives (`§FILM_GLASSES push {cue}`), the specs mockup is drawn from those lines.
//   The camera is moved only by the app's own paths: the spoken camera words, the walk-there overview, the clash row tap's fly, "go" / "move" (Drive-Thru step), the held Drive-Thru button (glide), the route's entrance recalibration. Nothing here moves it.
//   WHICH CLASH (measured before the take, logs/measure_route_rows.txt): the voice's "Clash" opens the pair MEP vs ARC whose 20 listed rows have NO entrance route; the pair STR vs MEP (a finger on its matrix cell) lists 12 rows with a route, the shortest route (row 16: 2 doors, first leg 14.2 m) is the one walked.
// Run: FILM_MOBILE=1 FILM_W=390 FILM_H=844 node take_walk.js <outDir> [durations.json]
'use strict';
process.env.FILM_MOBILE = '1'; process.env.FILM_CACHE = '1'; process.env.FILM_W = process.env.FILM_W || '390'; process.env.FILM_H = process.env.FILM_H || '844';
const path = require('path'), fs = require('fs');
const C = require(process.env.FILM_COMMON || '../film_talk_shorts/common.js'), { open, sleep } = C;
const DB = 'buildings/HHS_Office_Federated_extracted.db';
const wrap180 = a => { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; };
let K = null;
(async () => {
  K = await open(process.argv[2] || 'take_walk2_out', process.argv[3]); const { S, lines, waitLine, say } = K;
  // film-only overlay tweak: a phone has a finger, not a mouse pointer: hide the pointer arrow, keep the tap ripple
  //   and the ripple goes to the browser's TOP LAYER (a manual popover), because the app's own menu pills sit above any z-index (the Navigate tap's ripple was hidden behind them in a first build)
  await K.ctx.addInitScript(() => { window.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '#__cur svg{display:none!important}#__cur{position:fixed!important;right:auto!important;bottom:auto!important;margin:0!important;padding:0!important;border:0!important;background:none!important;overflow:visible!important;width:0!important;height:0!important}'; document.head.appendChild(st);
    const c = document.getElementById('__cur'); if (c && c.showPopover) { c.setAttribute('popover', 'manual'); try { c.showPopover(); } catch (e) { /* stays a z-index layer */ }
      // an app popover opened later (the menu pills) sits above ours in the top layer: every touch / press re-promotes the ripple layer, BEFORE the film's own handler draws the ripple
      const promote = () => { try { c.hidePopover(); c.showPopover(); } catch (e) { /* none */ } }; window.addEventListener('touchstart', promote, true); window.addEventListener('mousedown', promote, true);
      window.addEventListener('click', () => { for (const ms of [30, 120, 300]) setTimeout(promote, ms); }, true); }   // the app opens its menu popover on the click, AFTER the press: promote again once it has
    // the software-GL screencast can freeze for ~0.8 s while the app builds a menu (no frame is captured, a 0.5 s ripple falls inside the gap): after the film overlay draws its 0.5 s ripple, re-draw it with a 1.5 s life that stays bright for the first 0.9 s
    document.addEventListener('mousedown', () => { const r = document.getElementById('__rip'); if (r) { r.getAnimations().forEach(a => a.cancel()); r.animate([{ opacity: 1, transform: 'scale(.5)', offset: 0 }, { opacity: 0.9, transform: 'scale(1.2)', offset: 0.6 }, { opacity: 0, transform: 'scale(1.6)', offset: 1 }], { duration: 1500, easing: 'linear' }); } }, true); }); });
  // the page logs the HUD overlay's own DOM whenever it changes (what the phone shows), next to the cue's own § line
  await K.ctx.addInitScript(() => { if (!/\/viewer\/viewer\.html/.test(location.pathname)) return; let last = '';
    setInterval(() => { const b = document.getElementById('hud-cue'); const shown = !!b && getComputedStyle(b).display !== 'none'; const d = shown ? document.getElementById('hud-cue-dist').textContent : '', l = shown ? document.getElementById('hud-cue-label').textContent : '', r = shown ? document.getElementById('hud-cue-arrow').style.transform : '';
      const k = shown + '|' + d + '|' + l + '|' + r; if (k !== last) { last = k; console.log('§FILM_HUDDOM shown=' + shown + ' dist=' + JSON.stringify(d) + ' label=' + JSON.stringify(l) + ' rot=' + JSON.stringify(r)); } }, 50); });
  // ── pre-roll (NOT filmed, online): the viewer loads with ?hud=1; Find ▸ Ask opened once (mounts the Talk row), Talk tapped twice (loads the voice code), the bands warmed, then Find folded to its Talk pill ──
  const pg = await K.ctx.newPage(); K.watch(pg, 'v');
  await pg.goto(K.origin + '/viewer/viewer.html?db=' + DB + '&hud=1', { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 3000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  for (let i = 0; i < 100 && !(await pg.evaluate(() => typeof APP.hudCue === 'function')); i++) await sleep(100);
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200); await sleep(1500);
  // on a phone Talk starts by itself (§TALK_DEFAULT): the film shows the person's own tap turning it on, so the pre-roll leaves it OFF (loaded once, then off, remembered on this device)
  for (let i = 0; i < 150 && !(await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100); await sleep(1200);
  if (!(await pg.evaluate(() => window.__stub.listening))) { await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100); await sleep(800); }
  await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && (await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100);
  S('§FILM_FACT preroll_talk ' + JSON.stringify(await pg.evaluate(() => ({ stub: window.__stub.listening, phase: window.__findTalk.voice().state().phase }))));
  { let n = -1, quiet = 0; for (let i = 0; i < 400 && quiet < 4000; i++) { const c = lines.filter(l => /§FIND_TALK band /.test(l.text)).length; if (c === n) quiet += 100; else { n = c; quiet = 0; } await sleep(100); } S('§FILM_FACT preroll_bands ' + n); }
  await pg.evaluate(() => window.__findTalk.setSize('pill', 'preroll')); await sleep(1500);
  // the GLASSES are paired (pre-roll, online): a stand-in adapter registered through the app's own seam; it logs every cue the phone pushes to it (the specs mockup is drawn from these lines, never from the phone's own cue)
  await pg.evaluate(() => APP.registerHudDevice({ name: 'fake-glasses', push: c => console.log('§FILM_GLASSES push ' + JSON.stringify(c)) }));
  // ONE debugging session for every finger drag, opened BEFORE the network is cut: opening / closing one later silently ends the browser's offline emulation (the app then says "You are online.")
  const CDP = await K.ctx.newCDPSession(pg);
  const mk = await K.marker(pg, 'v'); K.T.t0 = mk.t0; S('§FILM_SYNC page=v node_on_ms=' + mk.on + ' node_off_ms=' + mk.off + ' footage_t0_ms=' + K.T.t0, 1);
  // ── OFFLINE (true, counted): the app and the voice code are in; from here the browser's network is cut and every non-local request is aborted; all attempts are counted ──
  const OFF = await require('./offline_wire.js').wireOffline(K.ctx, S);
  await pg.evaluate(() => console.log('§FILM_OFFLINE on navigator.onLine=' + navigator.onLine)); S('§FILM_OFFLINE on (context.setOffline(true) + route-abort of every non-local request; the app and the voice code were loaded before)');
  const fact = async (k, f) => S('§FILM_FACT ' + k + ' ' + JSON.stringify(await pg.evaluate(f)));
  const camOf = () => pg.evaluate(() => window.__filmCam());
  const hitPoint = sel => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const ok = (x, y) => { const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h)); };
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2; for (let d = 0; d <= Math.max(r.width, r.height); d += 3) for (const [dx, dy] of [[0, 0], [-d, 0], [d, 0], [0, -d / 2], [0, d / 2]]) { const x = cx + dx, y = cy + dy; if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height && x > 0 && x < innerWidth && y > 0 && y < innerHeight && ok(x, y)) return [x, y, r.x, r.y, r.width, r.height]; } return null; }, sel);
  const ttap = async (sel, label) => { const hp = await hitPoint(sel); if (!hp) { S('§FILM_SHOT NO HIT POINT for ' + sel); K.BAD.push('no hit point for ' + sel); return false; } S('§FILM_FACT tap_target ' + JSON.stringify({ sel, point: hp.slice(0, 2).map(Math.round), rect: hp.slice(2).map(Math.round) })); S('§FILM_SHOT ' + label); await pg.touchscreen.tap(hp[0], hp[1]); await sleep(300); return true; };
  await pg.mouse.move(200, 400); S('§FILM_SHOT 0 the viewer on a phone, HHS Office, ?hud=1; Find is folded to its Talk pill; glasses (stand-in adapter) paired'); await sleep(700);
  await fact('start_state', () => ({ size: window.__findTalk.size(), visible: window.__findTalk.visible(), building: APP.activeBuilding, cam: window.__filmCam(), hud: !!document.getElementById('hud-cue'), device: APP.hudDevice && APP.hudDevice.name, live: APP.hudDeviceLive, vw: [innerWidth, innerHeight], touch: navigator.maxTouchPoints }));
  // helpers: the next offer after a word; the end of an app line; the cue's own lines
  const ctxLog = (() => ({ find: window.__findTalk.size(), vis: window.__findTalk.visible(), list: !!(APP._clashListDiv && APP._clashListDiv.isConnected), pair: APP._currentClashPairLabel, at: APP._currentClashViewIdx, walk: !!APP.walkModeActive, wt: !!APP._walkThere, live: APP.hudDeviceLive }));
  const turn = async (name, word, o) => { o = o || {}; S('§FILM_STEP ' + name + ' says ' + JSON.stringify(word)); const j = await say(pg, word); if (o.walk !== false) { const a = await waitLine(/§NL_VOICE walk ask \d+\//, j, o.walkMs || 9000); S('§FILM_SHOT ' + (a >= 0 ? 'the app offers: ' + lines[a].text : 'no offer follows')); } return j; };
  const ttsEnd = async (re, j, ms) => { const t = Date.now(); for (;;) { for (let i = j; i < lines.length; i++) { const m = /§FILM_TTS end (".*")$/.exec(lines[i].text); if (m && re.test(JSON.parse(m[1]))) return i; } if (Date.now() - t > (ms || 40000)) return -1; await sleep(40); } };
  const pushes = () => lines.filter(l => /§FILM_GLASSES push /.test(l.text)).map(l => ({ t: l.ms, c: JSON.parse(l.text.replace(/^§FILM_GLASSES push /, '')) }));
  const lastPush = () => { const p = pushes(); return p.length ? p[p.length - 1].c : null; };
  const pushSettled = async (want, ms) => { let prev = '', same = 0; for (let i = 0; i < (ms || 200) && same < 5; i++) { await sleep(150); const c = lastPush(), k = JSON.stringify(c); same = (c && (!want || want(c)) && k === prev) ? same + 1 : 0; prev = k; } return lastPush(); };
  const cueFact = c => c && { arrowDeg: c.arrowDeg, distanceM: c.distanceM, label: c.label, pose: c.pose, target: c.target && (c.target.kind + ':' + c.target.id), mode: c.mode };
  const ln = n => ({ n, nPush: pushes().length });
  // film overlay only (not the app): a finger drag shows the ripple where the finger starts; the drag itself is a real CDP touch
  const drag = async (sel, dy, label) => { const hp = await hitPoint(sel); if (!hp) { S('§FILM_SHOT NO HIT POINT for ' + sel); K.BAD.push('no hit point for ' + sel); return false; } const x = hp[0], y = hp[1]; S('§FILM_SHOT ' + label); S('§FILM_FACT drag ' + JSON.stringify({ sel, from: [Math.round(x), Math.round(y)], dy }));
    await pg.evaluate(([px, py]) => { const c = document.getElementById('__cur'), r = document.getElementById('__rip'); if (!c || !r) return; try { c.hidePopover(); c.showPopover(); } catch (e) { /* none */ } c.style.display = 'block'; c.style.left = px + 'px'; c.style.top = py + 'px'; r.animate([{ opacity: 1, transform: 'scale(.5)' }, { opacity: 0.9, transform: 'scale(1.2)', offset: 0.6 }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 1500 }); }, [x, y]);
    await sleep(500); const cdp = CDP; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + dy * i / 8 }] }); await sleep(40); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(1600); return true; };
  const listState = () => pg.evaluate(() => { const A = APP, d = A._clashListDiv; if (!d || !d.isConnected) return null; const shown = e => !!e && e.getBoundingClientRect().height > 0, tx = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '';
    return { min: d.classList.contains('bim-peek-min'), h: Math.round(d.getBoundingClientRect().height), rows: [...d.querySelectorAll('[data-clash-idx]')].filter(shown).length, line: shown(d.querySelector('.bim-peek-line')) ? tx(d.querySelector('.bim-peek-line')) : null, row: tx(d.querySelector('[data-clash-idx="' + A._currentClashViewIdx + '"]')), idx: A._currentClashViewIdx }; });
  const boxState = () => pg.evaluate(() => { const g = document.getElementById('gothere-desc'); if (!g || g.style.display === 'none') return null; const shown = e => !!e && e.getBoundingClientRect().height > 0; return { h: Math.round(g.getBoundingClientRect().height), line: shown(g.querySelector('.bim-peek-line')) ? g.querySelector('.bim-peek-line').textContent : null, steps: [...g.querySelectorAll('li')].filter(shown).length, all: g.querySelectorAll('li').length }; });
  // a camera MOTION beat: say the word, let the view move, read it twice while moving (it must keep going); `still` reads it twice after "stop" (it must hold)
  const moveWord = async (name, word, ms) => { const a = await camOf(); S('§FILM_STEP ' + name + ' says ' + JSON.stringify(word)); await say(pg, word); await sleep(500); const m1 = await camOf(); await sleep(ms || 900); const m2 = await camOf(); S('§FILM_FACT mv_' + name + ' ' + JSON.stringify({ word, a, m1, m2, moving: await pg.evaluate(() => APP.camMoving()) })); };
  const stopWord = async name => { S('§FILM_STEP ' + name + ' says "stop"'); await say(pg, 'stop'); await sleep(600); const s1 = await camOf(); await sleep(900); const s2 = await camOf(); S('§FILM_FACT mv_' + name + ' ' + JSON.stringify({ word: 'stop', s1, s2, moving: await pg.evaluate(() => APP.camMoving()) })); };
  const asked = async (name, word, re) => { S('§FILM_STEP ' + name + ' says ' + JSON.stringify(word)); const j = await say(pg, word); const k = await ttsEnd(re, j, 40000); if (k < 0) K.BAD.push('the app did not ask after ' + word + ' -> TAKE REJECTED'); await sleep(300); };
  // ── beat 1: one finger tap on Talk; the voice moves the view (the Menu is not on): each word starts a motion that runs until "stop" ──
  await ttap('#find-talk-pill', '1 tap Talk (the pill)'); if ((await waitLine(/§FIND_TALK pill tap -> start/, 0, 20000)) < 0) K.BAD.push('the Talk tap did not start the mic -> TAKE REJECTED'); await sleep(900);
  { const ph = await pg.evaluate(() => window.__findTalk.voice().state().phase); S('§FILM_FACT talk_phase ' + JSON.stringify({ phase: ph })); if (ph !== 'listening') K.BAD.push('Talk is not listening after the tap (' + ph + ') -> TAKE REJECTED'); }
  await moveWord('zoom', 'zoom'); await stopWord('zoomstop');
  await moveWord('rotate', 'rotate'); await moveWord('higher', 'higher', 500); await stopWord('rotstop');
  await moveWord('move', 'move', 800); await moveWord('no', 'no', 800); await stopWord('movestop');
  // ── beat 2: "Menu" and "off": the Menu opens, then goes away; the view moves again ──
  await turn('menu', 'Menu', { walkMs: 60000 }); await fact('menu_on', () => ({ find: window.__findTalk.size(), menu: window.__findTalk.visible() }));
  S('§FILM_STEP off says "off"'); await say(pg, 'off'); await sleep(1800); await fact('menu_off', () => ({ find: window.__findTalk.size(), menu: window.__findTalk.visible() }));
  await moveWord('zout', 'zoom out'); await stopWord('zoutstop');
  // ── beat 3: "Clash": the list rests as ONE line; "next" moves it; "stop"; the handle pulls all rows up ──
  await turn('clash', 'Clash', { walkMs: 400000 }); await sleep(900); S('§FILM_FACT list_rest ' + JSON.stringify(await listState()));
  await turn('next0', 'next'); await sleep(1500); S('§FILM_FACT list_next ' + JSON.stringify(await listState()));
  S('§FILM_STEP stop says "stop"'); await say(pg, 'stop'); await sleep(900);
  await drag('.bim-peek-handle[data-edge=top]', -120, '3a pull the clash line up'); S('§FILM_FACT list_pulled ' + JSON.stringify(await listState()));
  // ── beat 4: another pair of the viewer's own matrix (finger), the one with a route ──
  await ttap('#clash-list-close', '4a close the clash list'); await sleep(900); await fact('after_list_close', ctxLog);
  await ttap('#mobile-trigger', '4a2 tap Menu'); await sleep(450); await ttap('#pill-inspect', '4b tap Inspect'); await sleep(450); await ttap('#drawer-row-clash', '4c tap Clash Matrix'); await sleep(900);
  for (let i = 0; i < 300 && !(await pg.evaluate(() => !!document.querySelector('[data-pair="STR|MEP"]'))); i++) await sleep(200);
  await ttap('[data-pair="STR|MEP"]', '4d tap the STR vs MEP cell'); for (let i = 0; i < 600 && !(await pg.evaluate(() => APP._currentClashPairLabel === 'STR vs MEP' && !!APP._clashListDiv && !APP._clashListPending && APP._clashListDiv.querySelectorAll('[data-clash-idx]').length > 0)); i++) await sleep(150); await sleep(800);
  await fact('after_cell', ctxLog);
  await turn('next1', 'next'); await fact('after_next1', ctxLog); await sleep(500);
  const ROW = 16, rowSel = '[data-clash-idx="' + ROW + '"]';
  { const cdp = CDP; const lb = await pg.evaluate(() => { const b = document.getElementById('clash-list-body') || APP._clashListDiv; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height * 0.8, r.y + r.height * 0.25, r.height]; });
    for (let k = 0; k < 6; k++) { const hp0 = await hitPoint(rowSel); if (hp0 && hp0[1] > 360 && hp0[1] < 780) break; S('§FILM_SHOT swipe the list up (finger)'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: lb[0], y: lb[1] }] }); for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: lb[0], y: lb[1] + (lb[2] - lb[1]) * i / 12 }] }); await sleep(30); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(500); } }
  { const j0 = lines.length; await ttap(rowSel, '4e tap clash row ' + ROW + ' (a route row of STR vs MEP)'); const a = await waitLine(/§NL_VOICE walk ask \d+\//, j0, 20000); S('§FILM_SHOT ' + (a >= 0 ? 'the app offers: ' + lines[a].text : 'NO OFFER after the row tap')); if (a < 0) K.BAD.push('no offer after the row tap -> TAKE REJECTED'); await fact('after_rowtap', ctxLog); await fact('rowtap_state', () => ({ offerNow: window.__findTalk.facade.offerNow(), wrapped: !!APP._flyToClash._talkWrapped, layers: window.__findTalk.facade.layers(), choices: window.__findTalk.facade.choicesNow(3), at: APP._currentClashViewIdx, voice: window.__findTalk.voice().state() })); await sleep(300); }
  // ── beat 5: "yes" → the whole path from above (not walking yet), the box = the level; "Map to walk there is displayed. Are you ready?" ──
  const overview = () => pg.evaluate(() => { const A = APP, g = document.getElementById('gothere-desc'), d = A._clashListDiv, v = new THREE.Vector3(); let n = 0, inb = 0; A.camera.updateMatrixWorld(); const lo = g ? g.getBoundingClientRect().bottom : 0, hi = d && d.isConnected ? d.getBoundingClientRect().top : innerHeight;
    A.scene.traverse(m => { if (!m.userData || m.userData._routeOwner !== 'gothere' || !m.geometry) return; const p = m.geometry.attributes.position; m.updateMatrixWorld(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).project(A.camera); const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; n++; if (v.z < 1 && x >= 0 && x <= innerWidth && y >= lo && y <= hi) inb++; } });
    return { walk: !!A.walkModeActive, pending: !!(A._walkThere && A._walkThere.pending), n, inb }; });
  { const j0 = lines.length; S('§FILM_STEP yes (walk there) says "yes"'); await say(pg, 'yes'); await ttsEnd(/Are you ready\?$/, j0, 120000); await sleep(1500); }
  S('§FILM_FACT overview ' + JSON.stringify(await overview())); S('§FILM_FACT list_overview ' + JSON.stringify(await listState())); S('§FILM_FACT box_rest ' + JSON.stringify(await boxState()));
  S('§FILM_STEP no says "no"'); await say(pg, 'no'); await sleep(900);
  await moveWord('overzoom', 'zoom', 1000); await stopWord('overstop');
  await drag('#gothere-desc .bim-peek-handle', 100, '5a pull the Level box down'); S('§FILM_FACT box_pulled ' + JSON.stringify(await boxState())); S('§FILM_SHOT steps shown');
  await fact('route_steps', () => { const A = APP, g = A.getRoomGraph(), nodes = g.nodesByGuid, er = A._goThereRoute, W = A._walkThere; const lis = [...document.querySelectorAll('#gothere-desc-steps li')].map(l => ({ kind: l.getAttribute('data-kind'), guid: l.getAttribute('data-guid'), text: l.textContent })), d = document.getElementById('gothere-desc'), r = d && d.getBoundingClientRect();
    const doors = []; (er ? er.path : []).forEach((gd, i) => { const n = nodes[gd]; if (!n) return; if (n.kind === 'exit') { const dg = String(gd).replace(/^EXIT::/, ''); if (er.path[i + 1] !== dg) doors.push(dg); } else if (n.kind === 'doorwp' && doors[doors.length - 1] !== gd) doors.push(gd); });
    const pos = doors.map(gd => { const n = nodes[gd] || nodes['EXIT::' + gd]; return n ? [n.cx, n.cy, n.cz] : null; }); return { lis, doors, pos, entrance: W && W.entrance && [W.entrance.x, W.entrance.y, W.entrance.z], shown: !!d && getComputedStyle(d).display !== 'none', rect: r && [r.x, r.y, r.width, r.height].map(Math.round), clash: A._currentClashes[A._currentClashViewIdx].slice(0, 2), clashIdx: A._currentClashViewIdx, walk: !!A.walkModeActive, steps: W ? W.steps.map(s => ({ kind: s.kind, guid: s.guid })) : null }; });
  await sleep(2500); await drag('#gothere-desc .bim-peek-handle', -100, '5b push the box back up'); S('§FILM_FACT box_pushed ' + JSON.stringify(await boxState()));
  await fact('ctx_after_yes1', ctxLog); const pre = pushes().length; S('§FILM_FACT glasses_pushes_before_ready ' + pre); if (pre) K.BAD.push('glasses got a push before the ready-yes -> TAKE REJECTED');
  // the compass is SIMULATED (the only simulated sensor): a `deviceorientation` event the walk module reads exactly as a phone's; the page logs each one with its own clock
  await pg.evaluate(() => { window.__compass = a => { console.log('§FILM_COMPASS alpha=' + a.toFixed(1)); window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: a, beta: 90, gamma: 0, absolute: false })); }; });
  const dev = a => pg.evaluate(al => window.__compass(al), a); const A0 = 100; await dev(A0); S('§FILM_COMPASS first reading alpha=' + A0 + ' (simulated: the phone held at rest)'); await sleep(900);
  // ── beat 6: "reset" asks again, "yes" drops in: "yes" to "Are you ready?" → "Ready." ; the glasses are re-calibrated at the route's entrance (step 0) and get the first cue ──
  await asked('ready_ask', 'reset', /^Are you ready\?$/);
  { const nR0 = lines.filter(l => /§WALK_RECAL/.test(l.text)).length; const j0 = lines.length; S('§FILM_STEP yes (ready) says "yes"'); await say(pg, 'yes'); await sleep(600); await dev(A0); await sleep(400); await dev(A0); S('§FILM_COMPASS resting reading alpha=' + A0 + ' once the walk is on (a phone streams its compass; the walk takes its straight-ahead from it)'); await ttsEnd(/^Ready\.$/, j0, 40000); for (let i = 0; i < 100 && !pushes().length; i++) await sleep(100);
    const c1 = await pushSettled(null, 120); S('§FILM_FACT cue_ready ' + JSON.stringify(cueFact(c1))); S('§FILM_FACT recal_lines ' + JSON.stringify(lines.filter(l => /§WALK_RECAL/.test(l.text)).slice(nR0).map(l => l.text))); if (!c1) K.BAD.push('no push after the ready-yes -> TAKE REJECTED'); await fact('ctx_after_ready', ctxLog); S('§FILM_FACT cue_walk_start ' + JSON.stringify(cueFact(c1))); }
  await fact('dropin', () => { const A = APP, w = A._walkThere, q = A.three2ifc(A.camera.position.x, A.camera.position.y, A.camera.position.z); return { walk: !!A.walkModeActive, wt: !!w, pending: !!(w && w.pending), m: w ? +Math.hypot(q.ix - w.entrance.x, q.iy - w.entrance.y).toFixed(2) : null }; });
  // ── beat 7: the compass turns 90 deg: the arrow swings; and back ──
  const sweep = async (from, to, stepDeg) => { const n = Math.max(1, Math.round(Math.abs(to - from) / stepDeg)); for (let k = 1; k <= n; k++) { await dev(((from + (to - from) * k / n) % 360 + 360) % 360); await sleep(120); } };
  S('§FILM_STEP compass turn ' + A0 + ' -> ' + (A0 + 90)); await sweep(A0, A0 + 90, 6); await sleep(3000); { const c = await pushSettled(null, 160); S('§FILM_FACT cue_turned ' + JSON.stringify(cueFact(c)) + ' compass_turn=90'); }
  await sleep(900); S('§FILM_STEP compass turn ' + (A0 + 90) + ' -> ' + A0); await sweep(A0 + 90, A0, 6); await sleep(3000); { const c = await pushSettled(null, 160); S('§FILM_FACT cue_ahead ' + JSON.stringify(cueFact(c)) + ' compass_turn=-90'); }
  // ── beat 6: "go" / "move": ONE Drive-Thru step each (0.6 m), the distance on the glasses falls; said as often as the door is far (the route's first leg is 14.6 m = 22 steps to reach the door's 1.5 m); at the door the target moves on.
  //   (The app's walk button is under the clash list, and closing the list closes the route: so the walking here is by voice only, as the owner's vocabulary says.) ──
  const doorOf = c => c && c.target && c.target.kind + ':' + c.target.id; const c00 = lastPush(); const T0 = doorOf(c00); S('§FILM_FACT walk_target0 ' + T0 + ' dist=' + (c00 && c00.distanceM));
  { const camA = await camOf(); let n = 0, moved = false; const seq = ['go', 'move']; const dists = [c00.distanceM];
    while (n < 40 && !moved) { const w = seq[n % 2]; n++; const cA = n <= 4 ? await camOf() : null; S('§FILM_STEP ' + w + ' says ' + JSON.stringify(w)); await say(pg, w); await sleep(350);
      if (n <= 4) { const c = await pushSettled(null, 60), cB = await camOf(); S('§FILM_FACT step_' + w + ' cue=' + JSON.stringify(cueFact(c)) + ' cam_moved=' + JSON.stringify(cA.pos.map((v, i) => +(cB.pos[i] - v).toFixed(3))) + ' steps=' + await pg.evaluate(() => APP.walkStepCount)); }
      const c = lastPush(); if (c) { dists.push(c.distanceM); moved = doorOf(c) !== T0; } }
    await sleep(900); const c = await pushSettled(null, 160), camB = await camOf(); S('§FILM_FACT cue_after_glide ' + JSON.stringify(cueFact(c)) + ' target_moved=' + moved + ' from=' + T0 + ' words=' + n + ' steps=' + await pg.evaluate(() => APP.walkStepCount) + ' cam_moved=' + JSON.stringify(camA.pos.map((v, i) => +(camB.pos[i] - v).toFixed(2))) + ' dists=' + JSON.stringify(dists));
    if (!moved) K.BAD.push('the target did not move to the next door -> TAKE REJECTED'); }
  // ── beat 7: the phone is turned (compass), "reset" → "Are you ready?", "yes" → re-calibrated at the route's entrance, step 0, the arrow to door 2 again ──
  S('§FILM_STEP compass turn ' + A0 + ' -> ' + (A0 + 60) + ' (the phone drifts)'); await sweep(A0, A0 + 60, 6); await sleep(500);
  { const j0 = lines.length; S('§FILM_STEP reset says "reset"'); await say(pg, 'reset'); await ttsEnd(/^Are you ready\?$/, j0, 40000); await sleep(300);
    const nP = pushes().length, nR0 = lines.filter(l => /§WALK_RECAL/.test(l.text)).length, j1 = lines.length; S('§FILM_STEP yes (ready again) says "yes"'); await say(pg, 'yes'); await ttsEnd(/^Ready\.$/, j1, 40000); for (let i = 0; i < 100 && pushes().length === nP; i++) await sleep(100);
    const c = await pushSettled(null, 160); S('§FILM_FACT cue_recal2 ' + JSON.stringify(cueFact(c)) + ' target0=' + T0); S('§FILM_FACT recal_lines2 ' + JSON.stringify(lines.filter(l => /§WALK_RECAL/.test(l.text)).slice(nR0).map(l => l.text))); await fact('ctx_after_ready2', ctxLog); }
  await sleep(1200);
  // ── beat 8: "thanks" ──
  await turn('thanks', 'thanks', { walk: false }); await waitLine(/§FILM_TTS end "You're welcome/, 0, 20000); await sleep(2500);
  { const slow = lines.filter(l => /§FIND_TALK line "(I've stopped listening|I didn't hear anything)/.test(l.text)); if (slow.length) K.BAD.push('the app timed out (' + slow.map(l => l.text.slice(0, 60)).join(' | ') + ') -> TAKE REJECTED'); }
  { const on = lines.filter(l => /§NET_STATE online|§NET_STATUS online/.test(l.text) && l.ms > K.T.t0); if (on.length) K.BAD.push('the app saw the network come back during the footage -> TAKE REJECTED'); }
  S('§FILM_SHOT end of the footage');
  K.dump(); S(require('./offline_wire.js').line(OFF), 1);
  await K.finish({ pages: { v: pg }, segments: { v: { on: mk.on, off: mk.off, t0: mk.t0 } } });
})().catch(e => { console.log('§FILM_TAKE FATAL ' + (e && e.stack || e)); if (K) K.dump(); process.exit(1); });
