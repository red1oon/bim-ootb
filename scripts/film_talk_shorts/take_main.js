// ⚠ DO NOT REMOVE — Scope: the TAKE of the ONE film "Your hands and eyes are busy" (prompts/FILM_NL_TALKBOX.md PART 6, owner 2026-12-06: "Redo the film so that the canvas also reflect actual zooming into the items selected, while more dialogue is replied to
//   go beyond 1:30s"). Drives the REAL viewer (HHS Office, the public sample) and the REAL ERP (GardenWorld demo, GardenAdmin) in one browser context (the viewer and the ERP share an origin, hence the OPFS store the push writes), headless, software GL.
//   READ <out>/take.log AFTER EVERY RUN — the exit code is not evidence. Every name / number the film shows or says comes from this log (§FIND_TALK / §NL_VOICE / §PROJ_PUSH / §IDEMPIERE-* / §FILM_*), never the storyboard.
//   The camera is NEVER moved by this script during the take: every zoom in the film is the viewer's own group-zoom after a spoken category (§GROUP_ZOOM); the page logs its camera (§FILM_CAM) and the frame of the selected set (§FILM_FRAME).
// Run: node take_main.js <outDir> [durations.json]
'use strict';
const C = require('./common.js'), { open, sleep } = C;
const DB = 'buildings/HHS_Office_Federated_extracted.db';
let K = null;
(async () => {
  K = await open(process.argv[2] || 'take_main_out', process.argv[3]); const { S, lines, waitLine, say, tap } = K;
  // pre-roll 1 (NOT filmed): the ERP is signed in once in this browser profile (GardenAdmin), then closed — the device is "already signed in"
  const e0 = await K.ctx.newPage(); K.watch(e0, 'e0'); await e0.goto(K.origin + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin', { waitUntil: 'domcontentloaded', timeout: 120000 });
  S('§FILM_FACT preroll_signin ' + JSON.stringify(await waitLine(/§UDP8-SESSION open/, 0, 120000).then(i => i >= 0 ? lines[i].text.slice(0, 160) : 'NO SESSION LINE'))); await sleep(2500); await e0.close();
  // pre-roll 2 (NOT filmed): the viewer, Find ▸ Ask opened once (mounts the Talk row), Talk tapped twice (loads the voice code), the bands warmed, then Find folded to its Talk pill (a size the app remembers)
  const pg = await K.ctx.newPage(); K.watch(pg, 'v');
  await pg.goto(K.origin + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 3000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200); await sleep(1500);
  await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100); await sleep(800);
  await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && (await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100);
  { let n = -1, quiet = 0; for (let i = 0; i < 400 && quiet < 4000; i++) { const c = lines.filter(l => /§FIND_TALK band /.test(l.text)).length; if (c === n) quiet += 100; else { n = c; quiet = 0; } await sleep(100); } S('§FILM_FACT preroll_bands ' + n); }
  await pg.evaluate(() => window.__findTalk.setSize('pill', 'preroll')); await sleep(1500);
  const mk = await K.marker(pg, 'v'); K.T.t0 = mk.t0; S('§FILM_SYNC page=v node_on_ms=' + mk.on + ' node_off_ms=' + mk.off + ' footage_t0_ms=' + K.T.t0, 1);
  const fact = async (k, f, p) => S('§FILM_FACT ' + k + ' ' + JSON.stringify(await (p || pg).evaluate(f)));
  const camOf = () => pg.evaluate(() => window.__filmCam());
  await pg.mouse.move(600, 300); S('§FILM_SHOT 0 the viewer, HHS Office; Find is folded to its Talk pill (top right)'); await sleep(700);
  await fact('start_state', () => ({ size: window.__findTalk.size(), visible: window.__findTalk.visible(), building: APP.activeBuilding, cam: window.__filmCam() }));
  // one spoken turn: the person says it (scheduled in the page), the app's reply is spoken inside the same call; then, when a walk is expected, the offer that follows the reply
  const walkAfter = async (j, ms) => { const a = await waitLine(/§NL_VOICE walk ask \d+\//, j, ms || 9000); S('§FILM_SHOT ' + (a >= 0 ? 'the app offers: ' + lines[a].text : 'no offer follows')); return a; };
  const turn = async (name, word, o) => { o = o || {}; S('§FILM_STEP ' + name + ' says ' + JSON.stringify(word)); const j = await say(pg, word); if (o.walk !== false) await walkAfter(j, o.walkMs); return j; };
  // a category: the camera before / after (the viewer's own group-zoom runs; nothing here moves it), the frame of the selected set, the cost read-back
  const category = async (name, word, wantCost) => {
    const before = await camOf(); S('§FILM_CAMERA label=' + name + ' phase=before ' + JSON.stringify(before));
    const j = await turn(name, word, { walk: false }); const still = await pg.evaluate(() => window.__filmCamStill(900, 40000)); const after = await camOf();
    S('§FILM_CAMERA label=' + name + ' phase=after still=' + still + ' ' + JSON.stringify(after)); await pg.evaluate(l => window.__filmFrame(l), name);
    const iC = lines.findIndex((l, i) => i >= j && /§FIND_TALK category /.test(l.text)); S('§FILM_FACT category_' + name + ' ' + (iC >= 0 ? lines[iC].text : 'NONE'));
    if (iC < 0 || (wantCost && !/-> "[^"]*cost USD/.test(lines[iC].text))) K.BAD.push(name + ': no category line / no cost in the sentence -> TAKE REJECTED');
    await walkAfter(j, 9000); return j; };
  // ── beat 1: one tap on Talk ──
  await tap(pg, '#find-talk-pill', '1 tap Talk (the pill)'); await waitLine(/§FIND_TALK pill tap -> start/, 0, 20000); await sleep(300);
  // ── beat 2: "Menu" → Find ▸ Ask opens; "stop" ends the walk it starts (a new topic needs "stop" first) ──
  await turn('menu', 'Menu'); await turn('stop0', 'stop', { walk: false });
  // ── beat 3: a question, answered aloud (a count: Talk does not move the camera for it — measured, a finding) ──
  const cB = await camOf(); S('§FILM_CAMERA label=doors phase=before ' + JSON.stringify(cB));
  await turn('doors', 'how many doors'); await sleep(1500); S('§FILM_CAMERA label=doors phase=after ' + JSON.stringify(await camOf()));
  // ── beat 4: "help" → the spoken choices line; the walk: "next" skips an offer, "yes" runs the next one ──
  await turn('help', 'help'); await turn('next', 'next'); await turn('yes', 'yes');
  // ── beat 5: "stop", then "show doors": a list question — Find answers, selects and frames NOTHING (camera numbers logged: a finding) ──
  await turn('stop1', 'stop', { walk: false }); S('§FILM_CAMERA label=show-doors phase=before ' + JSON.stringify(await camOf()));
  await turn('show-doors', 'show doors'); await sleep(1500); S('§FILM_CAMERA label=show-doors phase=after ' + JSON.stringify(await camOf()));
  // ── beat 6: "stop", then a category: the canvas zooms onto the storey (the viewer's own group-zoom) ──
  await turn('stop2', 'stop', { walk: false }); await category('Level 1', 'Level 1', false);
  await turn('stop3', 'stop', { walk: false }); await category('Level 2', 'Level 2', true);
  // ── beat 7: "send to ERP" → "Say yes to run send to ERP" → "yes" → the Project Order ──
  await turn('stop4', 'stop', { walk: false }); const nPush = () => lines.filter(l => /§PROJ_PUSH project=/.test(l.text)).length; S('§FILM_FACT pushes_before ' + nPush());
  let j = await turn('send', 'send to ERP', { walk: false }); await waitLine(/§FILM_TTS end "Say yes to run/, j, 30000); S('§FILM_FACT pushes_at_gate ' + nPush());
  j = await turn('yes-push', 'yes', { walk: false }); await waitLine(/§FIND_TALK push /, j, 120000); await waitLine(/§FILM_TTS end "Project Order/, j, 90000); S('§FILM_FACT pushes_after ' + nPush());
  const link = await pg.evaluate(() => { const a = document.getElementById('find-erp-open'); return a ? { shown: getComputedStyle(a).display !== 'none', text: a.textContent, href: a.getAttribute('href'), target: a.target } : null; }); S('§FILM_FACT link ' + JSON.stringify(link));
  if (!link || !link.shown) { K.BAD.push('the push did not report (no open link) -> TAKE REJECTED'); K.dump(); await K.finish({ pages: { v: pg }, segments: {} }); return; }
  await walkAfter(j, 6000); await turn('stop5', 'stop', { walk: false }); await sleep(500);
  // ── beat 8: the push's own "open ↗" link → the ERP opens in a new tab and lands on the order (the device is signed in) ──
  const popP = K.ctx.waitForEvent('page', { timeout: 40000 }); await tap(pg, '#find-erp-open', '8 tap open ↗ (the push\'s own link)'); const iTap = lines.length - 1;
  const ep = await popP; K.watch(ep, 'p'); S('§FILM_FACT popup_url ' + JSON.stringify(ep.url().replace(/^https?:\/\/[^/]+/, '')));
  const iLand = await waitLine(/§IDEMPIERE-DEEPLINK record=|§IDEMPIERE-DEEPLINK landed/, iTap, 120000); S('§FILM_FACT landed ' + (iLand >= 0 ? lines[iLand].text : 'NONE'));
  const iDev = lines.findIndex(l => /§IDEMPIERE-DEVICELOGIN/.test(l.text)); S('§FILM_FACT devicelogin ' + (iDev >= 0 ? lines[iDev].text : 'NONE'));
  await ep.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 }).catch(() => {}); await sleep(2500);
  await fact('erp_state', () => { const st = window.__idmpHowto && window.__idmpHowto.state ? window.__idmpHowto.state() : null; let row = null; try { const r = window.__idmpDb.exec('SELECT C_Project_ID, Value, Name FROM C_Project WHERE C_Project_ID=' + (st && st.key)); row = r.length ? r[0].values[0] : null; } catch (e) { row = 'err ' + e.message; }
    return { login: getComputedStyle(document.getElementById('idmp-login')).display, role: window.APP && window.APP.roleId, state: st, row: row, url: location.href.replace(/^https?:\/\/[^/]+/, '') }; }, ep);
  const mk2 = await K.marker(ep, 'p'); S('§FILM_SYNC page=p node_on_ms=' + mk2.on + ' node_off_ms=' + mk2.off + ' page_t0_ms=' + mk2.t0, 1);
  S('§FILM_SHOT the ERP, on the order'); await sleep(2800); await ep.close(); await pg.bringToFront(); await sleep(600); await pg.evaluate(() => console.log('§FILM_PIECE v2'));
  // ── beat 9: back in the viewer: fold to audio only (a tap by design) → only the mic dot; a question answered aloud while the canvas still frames the storey ──
  await K.waitLine(/§FILM_PIECE v2/, 0, 20000); await fact('pre_fold', () => ({ size: window.__findTalk.size(), visible: window.__findTalk.visible(), cam: window.__filmCam() }));
  const iFold = lines.length; await tap(pg, '#find-talk-s-audio', '9 tap Audio only'); await waitLine(/§FIND_TALK size open→audio/, iFold, 8000); await sleep(400);
  await fact('audio_only', () => { const q = s => document.querySelector(s), vis = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
    return { size: window.__findTalk.size(), visible: window.__findTalk.visible(), panel: vis(q('#find-panel')), pill: vis(q('#find-talk-pill')), row: vis(q('#find-talk-row')), float: vis(q('#find-talk-float')), dot: vis(q('#find-talk-dot')), dotRect: (r => [r.x, r.y, r.width, r.height].map(Math.round))(q('#find-talk-dot').getBoundingClientRect()), cam: window.__filmCam() }; });
  await pg.evaluate(() => window.__filmFrame('audio-only'));
  await turn('storeys', 'how many storeys'); await sleep(300); S('§FILM_CAMERA label=storeys phase=after ' + JSON.stringify(await camOf()));
  // ── beat 10: "stop", "louder" once, "thanks" ──
  await turn('stop6', 'stop', { walk: false }); await turn('louder', 'louder', { walk: false }); await turn('thanks', 'thanks', { walk: false });
  await waitLine(/§FILM_TTS end "You're welcome/, 0, 20000); await sleep(2500);   // the page stays alive after the footage so the screencast file runs past the last frame the film uses
  { const slow = lines.filter(l => /§FIND_TALK line "(I've stopped listening|I didn't hear anything)/.test(l.text) && l.page === 'v'); if (slow.length) K.BAD.push('the app timed out while a slow selection ran (' + slow.map(l => l.text.slice(0, 60)).join(' | ') + ') -> TAKE REJECTED'); }
  S('§FILM_SHOT end of the footage');
  await K.finish({ pages: { v: pg, p: ep }, segments: { v: { on: mk.on, off: mk.off, t0: mk.t0 }, p: { on: mk2.on, off: mk2.off, t0: mk2.t0 } } });
})().catch(e => { console.log('§FILM_TAKE FATAL ' + (e && e.stack || e)); if (K) K.dump(); process.exit(1); });
