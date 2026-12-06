// ⚠ DO NOT REMOVE — Scope: the TAKE of the film "Augmented Display" (prompts/FILM_NL_TALKBOX.md PART 7; bim-compiler prompts/HUD_GLASSES_CUES.md film plan). READ <out>/take.log AFTER EVERY RUN — the exit code is not evidence.
//   The REAL viewer (HHS Office, the public sample) at a PHONE viewport (390x844, mobile emulation, touch), `?hud=1`, Talk. Shares scripts/film_talk_shorts/common.js (static server, software-GL headless browser, recorder, § collector, stub recogniser / speaker seam).
//   OFFLINE IS REAL: after the app has loaded (and the voice code is in) the context goes `setOffline(true)` and a route aborts every non-local request; EVERY request attempted from then on is counted (§FILM_OFFLINE) and the film witness FAILS if any left the machine.
//   The camera is never moved by this script except through the app's own paths: Find's group-zoom (a category said), the Walk start (Menu > Navigate > Walk > SET, finger taps) and, in walk mode, a SYNTHETIC `deviceorientation` event (the compass is the only simulated sensor; said on the closing card).
//   The viewer's own HUD cue (viewer/hud_cue.js) is the only source of the arrow / distance / label: the page logs its overlay DOM (§FILM_HUDDOM) next to the cue's own § line (§HUD_CUE).
// Run: FILM_MOBILE=1 FILM_W=390 FILM_H=844 node take_ad.js <outDir> [durations.json]
'use strict';
process.env.FILM_MOBILE = '1'; process.env.FILM_CACHE = '1'; process.env.FILM_W = process.env.FILM_W || '390'; process.env.FILM_H = process.env.FILM_H || '844';
const path = require('path'), fs = require('fs');
const C = require('../film_talk_shorts/common.js'), { open, sleep } = C;
const DB = 'buildings/HHS_Office_Federated_extracted.db';
const wrap180 = a => { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; };
let K = null;
(async () => {
  K = await open(process.argv[2] || 'take_ad_out', process.argv[3]); const { S, lines, waitLine, say } = K;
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
  await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100); await sleep(800);
  await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && (await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100);
  { let n = -1, quiet = 0; for (let i = 0; i < 400 && quiet < 4000; i++) { const c = lines.filter(l => /§FIND_TALK band /.test(l.text)).length; if (c === n) quiet += 100; else { n = c; quiet = 0; } await sleep(100); } S('§FILM_FACT preroll_bands ' + n); }
  await pg.evaluate(() => window.__findTalk.setSize('pill', 'preroll')); await sleep(1500);
  const mk = await K.marker(pg, 'v'); K.T.t0 = mk.t0; S('§FILM_SYNC page=v node_on_ms=' + mk.on + ' node_off_ms=' + mk.off + ' footage_t0_ms=' + K.T.t0, 1);
  // ── OFFLINE (true, counted): the app and the voice code are in; from here the browser's network is cut and every non-local request is aborted; all attempts are counted ──
  const OFF = await require('./offline_wire.js').wireOffline(K.ctx, S);   // context.setOffline(true) + one route (local answered by node, everything else aborted) + counters
  await pg.evaluate(() => console.log('§FILM_OFFLINE on navigator.onLine=' + navigator.onLine)); S('§FILM_OFFLINE on (context.setOffline(true) + route-abort of every non-local request; the app and the voice code were loaded before)');
  const fact = async (k, f) => S('§FILM_FACT ' + k + ' ' + JSON.stringify(await pg.evaluate(f)));
  const camOf = () => pg.evaluate(() => window.__filmCam());
  const hitPoint = sel => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); const ok = (x, y) => { const h = document.elementFromPoint(x, y); return h && (h === e || e.contains(h)); };
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2; for (let d = 0; d <= Math.max(r.width, r.height); d += 3) for (const [dx, dy] of [[0, 0], [-d, 0], [d, 0], [0, -d / 2], [0, d / 2]]) { const x = cx + dx, y = cy + dy; if (x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height && x > 0 && x < innerWidth && y > 0 && y < innerHeight && ok(x, y)) return [x, y, r.x, r.y, r.width, r.height]; } return null; }, sel);
  // a FINGER tap (touchscreen): the film's overlay draws the ripple where the page saw the touch
  const ttap = async (sel, label) => { const hp = await hitPoint(sel); if (!hp) { S('§FILM_SHOT NO HIT POINT for ' + sel); K.BAD.push('no hit point for ' + sel); return; } S('§FILM_FACT tap_target ' + JSON.stringify({ sel, point: hp.slice(0, 2).map(Math.round), rect: hp.slice(2).map(Math.round) })); S('§FILM_SHOT ' + label); await pg.touchscreen.tap(hp[0], hp[1]); await sleep(300); };
  await pg.mouse.move(200, 400); S('§FILM_SHOT 0 the viewer on a phone, HHS Office, ?hud=1; Find is folded to its Talk pill'); await sleep(700);
  await fact('start_state', () => ({ size: window.__findTalk.size(), visible: window.__findTalk.visible(), building: APP.activeBuilding, cam: window.__filmCam(), hud: !!document.getElementById('hud-cue'), cue: APP.hudCue(), vw: [innerWidth, innerHeight], touch: navigator.maxTouchPoints }));
  const walkAfter = async (j, ms) => { const a = await waitLine(/§NL_VOICE walk ask \d+\//, j, ms || 9000); S('§FILM_SHOT ' + (a >= 0 ? 'the app offers: ' + lines[a].text : 'no offer follows')); return a; };
  const turn = async (name, word, o) => { o = o || {}; S('§FILM_STEP ' + name + ' says ' + JSON.stringify(word)); const j = await say(pg, word); if (o.walk !== false) await walkAfter(j, o.walkMs); return j; };
  // the cue's own lines: the latest §HUD_CUE of the page, parsed
  const lastCue = () => { for (let i = lines.length - 1; i >= 0; i--) { const m = /§HUD_CUE arrowDeg=(\S+) distanceM=(\S+) dzM=\S+ label="([^"]*)" pose=(\w+) target=(\S+)/.exec(lines[i].text); if (m) return { arrowDeg: +m[1], distanceM: +m[2], label: m[3], pose: m[4], target: m[5] }; if (/§HUD_CUE none/.test(lines[i].text)) return null; } return null; };
  const cueSettled = async (want, ms) => { let prev = '', same = 0; for (let i = 0; i < (ms || 200) && same < 5; i++) { await sleep(150); const c = lastCue(); const k = JSON.stringify(c); same = (c && (!want || want(c)) && k === prev) ? same + 1 : 0; prev = k; } return lastCue(); };
  // a category: the viewer's own group-zoom runs (nothing here moves the camera); the cue follows the selection
  const category = async (name, word) => {
    const before = await camOf(); S('§FILM_CAMERA label=' + name + ' phase=before ' + JSON.stringify(before));
    const j = await turn(name, word, { walk: false }); const still = await pg.evaluate(() => window.__filmCamStill(900, 60000)); const after = await camOf(); S('§FILM_CAMERA label=' + name + ' phase=after still=' + still + ' ' + JSON.stringify(after));
    const iC = lines.findIndex((l, i) => i >= j && /§FIND_TALK category /.test(l.text)); S('§FILM_FACT category_' + name + ' ' + (iC >= 0 ? lines[iC].text : 'NONE')); if (iC < 0) K.BAD.push(name + ': no category line -> TAKE REJECTED');
    const c = await cueSettled(x => x.label === name, 120); S('§FILM_FACT cue_after_' + name + ' ' + JSON.stringify(c)); if (!c || c.label !== name) K.BAD.push(name + ': no cue for the label -> TAKE REJECTED');
    await walkAfter(j, 9000); return j; };
  // ── beat 1: one finger tap on Talk ──
  await ttap('#find-talk-pill', '1 tap Talk (the pill)'); await waitLine(/§FIND_TALK pill tap -> start/, 0, 20000); await sleep(300);
  // ── beat 2: "Menu" → Find ▸ Ask opens; "stop" ends the walk it starts ──
  await turn('menu', 'Menu'); await turn('stop0', 'stop', { walk: false });
  // ── beat 3: "Level 2" → the phone selects it, the viewer's own zoom, the cue appears ──
  await category('Level 2', 'Level 2');
  // ── beat 4: the checkpoint, on the PHONE: the app offers questions on the phone; the person skips one ("next") and confirms the next with a spoken "yes" (never on the specs); then "stop" ends the walk of offers ──
  await turn('next', 'next'); await turn('yes', 'yes'); await turn('stop1', 'stop', { walk: false });
  // ── beat 5: Walk mode on (the real path: Menu ▸ Navigate ▸ Walk ▸ SET, finger taps); the phone's first compass reading ──
  await ttap('#find-talk-s-pill', '4a fold Find to the pill'); await sleep(350);
  await ttap('#mobile-trigger', '4b tap Menu'); await sleep(450); await ttap('#pill-navigate', '4c tap Navigate'); await sleep(450); await ttap('#drawer-row-walk', '4d tap Walk'); await sleep(450);
  await ttap('#walk-anchor-prompt button:not(.cancel)', '4e tap SET (anchor at the entrance)'); await waitLine(/§WALK_INIT/, 0, 20000); await sleep(300);
  await ttap('#mobile-trigger', '4f close the menu'); await sleep(300);
  await fact('walk_state', () => ({ walkModeActive: !!APP.walkModeActive, cam: window.__filmCam(), drive: !!document.getElementById('drive-thru-btn') }));
  // the compass is SIMULATED (the only simulated sensor): a `deviceorientation` event the walk module reads exactly as a phone's; the page logs each one with its own clock
  await pg.evaluate(() => { window.__compass = a => { console.log('§FILM_COMPASS alpha=' + a.toFixed(1)); window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: a, beta: 90, gamma: 0, absolute: false })); }; });
  const dev = a => pg.evaluate(al => window.__compass(al), a);
  const A0 = 100; await dev(A0); S('§FILM_COMPASS first reading alpha=' + A0 + ' (simulated: the phone at rest, facing the door)'); await sleep(900);
  const c0 = await cueSettled(x => x.pose === 'walk', 120); S('§FILM_FACT cue_walk_start ' + JSON.stringify(c0)); if (!c0 || c0.pose !== 'walk') K.BAD.push('no walk-pose cue -> TAKE REJECTED');
  // ── beat 6: the person looks around (turns 90 deg: the arrow swings), then turns back toward the arrow ──
  const sweep = async (from, to, stepDeg) => { const n = Math.max(1, Math.round(Math.abs(to - from) / stepDeg)); for (let k = 1; k <= n; k++) { await dev(((from + (to - from) * k / n) % 360 + 360) % 360); await sleep(120); } };
  S('§FILM_STEP compass turn ' + A0 + ' -> ' + (A0 + 90)); await sweep(A0, A0 + 90, 6); await sleep(300); const c1 = await cueSettled(x => x.pose === 'walk', 160); S('§FILM_FACT cue_turned ' + JSON.stringify(c1) + ' compass_turn=90');
  await sleep(900); S('§FILM_STEP compass turn ' + (A0 + 90) + ' -> ' + A0); await sweep(A0 + 90, A0, 6); await sleep(300); const c2 = await cueSettled(x => x.pose === 'walk', 160); S('§FILM_FACT cue_ahead ' + JSON.stringify(c2) + ' compass_turn=-90');
  // ── beat 7: walk toward the target: the app's own Drive-Thru button, HELD (a finger hold = glide); the distance on the cue falls ──
  const hp = await hitPoint('#drive-thru-btn'); const cdp = await K.ctx.newCDPSession(pg); S('§FILM_SHOT 6 hold the walk button (glide)'); const camA = await camOf();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: hp[0], y: hp[1] }] }); await sleep(2800); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(900);
  const c3 = await cueSettled(x => x.pose === 'walk', 160); const camB = await camOf(); S('§FILM_FACT cue_after_glide ' + JSON.stringify(c3) + ' cam_moved=' + JSON.stringify(camA.pos.map((v, i) => +(camB.pos[i] - v).toFixed(2))));
  // ── beat 8: "thanks" (the mic goes off, Find folds back) ──
  await turn('thanks', 'thanks', { walk: false });
  await waitLine(/§FILM_TTS end "You're welcome/, 0, 20000); await sleep(2500);
  { const slow = lines.filter(l => /§FIND_TALK line "(I've stopped listening|I didn't hear anything)/.test(l.text)); if (slow.length) K.BAD.push('the app timed out (' + slow.map(l => l.text.slice(0, 60)).join(' | ') + ') -> TAKE REJECTED'); }
  S('§FILM_SHOT end of the footage');
  K.dump(); S(require('./offline_wire.js').line(OFF), 1);
  await K.finish({ pages: { v: pg }, segments: { v: { on: mk.on, off: mk.off, t0: mk.t0 } } });
})().catch(e => { console.log('§FILM_TAKE FATAL ' + (e && e.stack || e)); if (K) K.dump(); process.exit(1); });
