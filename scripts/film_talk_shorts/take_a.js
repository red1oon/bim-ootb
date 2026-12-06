// ⚠ DO NOT REMOVE — Scope: the TAKE of Film A "Ask your building out loud" (prompts/FILM_NL_TALKBOX.md PART 6). Drives the REAL viewer/viewer.html on HHS Office (the public sample), Find ▸ Ask, headless, software GL, 1920x850 screencast.
//   READ <out>/take.log AFTER EVERY RUN — the exit code is not evidence. Every name / number the film shows or says comes from this log (§FIND_TALK / §NL_VOICE / §FILM_FACT), never the storyboard.
// Run: node take_a.js <outDir> [durations.json]     (durations.json from voices.py; absent → an estimate, PASS 1 only)
'use strict';
const C = require('./common.js'), { open, sleep } = C;
const DB = 'buildings/HHS_Office_Federated_extracted.db';
const Q1 = 'how many doors', Q3 = process.env.LAST || 'how many storeys';   // the follow-up 'and on level 2' was tried in the dry take: Talk refuses it (`§NL_VOICE snap heard="and on level 2" -> null`), so it is NOT in the film
let K = null;
(async () => {
  K = await open(process.argv[2] || 'take_a_out', process.argv[3]); const { S, lines, waitLine, say, tap, rectOf, lastTtsEnd } = K;
  const pg = await K.ctx.newPage(); K.watch(pg, 'v');
  await pg.goto(K.origin + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 3000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  // pre-roll (NOT filmed): open Find ▸ Ask once (this mounts the Talk row and its pill), tap Talk once and again (the first tap loads the voice code), then fold Find to its Talk pill — a size the app remembers per device
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200); await sleep(1500);
  await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100); await sleep(800);
  await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && (await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100);
  // warm the Ask list's bands (one per animation frame, slow on software GL): leave Ask open until no new `§FIND_TALK band` line has come for 4 s, THEN fold (the bands are cached per scope + question, so the filmed Menu does not recompute them)
  { let n = -1, quiet = 0; for (let i = 0; i < 400 && quiet < 4000; i++) { const c = lines.filter(l => /§FIND_TALK band /.test(l.text)).length; if (c === n) quiet += 100; else { n = c; quiet = 0; } await sleep(100); } S('§FILM_FACT preroll_bands ' + n); }
  await pg.evaluate(() => window.__findTalk.setSize('pill', 'preroll')); await sleep(1500);
  const mk = await K.marker(pg, 'v'); K.T.t0 = mk.t0; S('§FILM_SYNC page=v node_on_ms=' + mk.on + ' node_off_ms=' + mk.off + ' footage_t0_ms=' + K.T.t0, 1);
  const seg = { page: 'v', on: mk.on, off: mk.off, t0: K.T.t0 };
  await pg.evaluate(() => { window.__gaps = []; let last = performance.now(); setInterval(() => { const n = performance.now(); if (n - last > 400) window.__gaps.push([Math.round(n - last)]); last = n; }, 50); });
  await pg.mouse.move(1000, 470);
  const fact = async (k, f) => S('§FILM_FACT ' + k + ' ' + JSON.stringify(await pg.evaluate(f)));
  S('§FILM_SHOT 0 the viewer, HHS Office; Find is folded to its Talk pill (top right)'); await sleep(900);
  await fact('start_state', () => ({ size: window.__findTalk.size(), visible: window.__findTalk.visible(), panel: getComputedStyle(document.getElementById('find-panel')).display, building: APP.activeBuilding }));
  S('§FILM_FACT pill_rect ' + JSON.stringify(await rectOf(pg, '#find-talk-pill')));
  // beat 1: one tap on Talk
  await tap(pg, '#find-talk-pill', '1 tap Talk (the pill)'); await waitLine(/§FIND_TALK pill tap -> start/, 0, 8000); await sleep(900);
  await fact('gaps_after_tap', () => window.__gaps.splice(0));
  await fact('listening', () => ({ cls: document.getElementById('find-talk-pill').className, txt: document.getElementById('find-talk-txt').textContent }));
  // beat 2: "Menu" → Find ▸ Ask opens, "Here is the menu."
  let i0 = lines.length, j = await say(pg, 'Menu', { after: Date.now() });
  await waitLine(/§FILM_TTS end "Here is the menu\./, j, 15000); await sleep(200);
  await fact('after_menu', () => ({ size: window.__findTalk.size(), visible: window.__findTalk.visible(), panel: getComputedStyle(document.getElementById('find-panel')).display, ask: !!(window.APP.askIsActive && APP.askIsActive()) }));
  const walkOf = async from => { const a = await waitLine(/§NL_VOICE walk ask \d+\//, from, 20000); if (a >= 0) S('§FILM_SHOT the app offers: ' + lines[a].text); return a; };
  let a = await walkOf(j);
  // beat 3: the question
  j = await say(pg, Q1, { walkAsk: a >= 0 ? a : null, after: Date.now() }); const iAns1 = await waitLine(/§FIND_TALK ask /, j, 20000); S('§FILM_FACT answer1 ' + (iAns1 >= 0 ? lines[iAns1].text : 'NONE'));
  const iEnd1 = await waitLine(/§FILM_TTS end "(?!Do you|Here)/, j, 15000);
  // beat 4: fold to audio only (a tap by design: the audio-only button of Find's Talk row) while the app is already offering its next question; only the mic dot stays
  await fact('pre_fold', () => ({ size: window.__findTalk.size(), visible: window.__findTalk.visible(), panelRect: (r => [r.x, r.y, r.width, r.height].map(Math.round))(document.getElementById('find-panel').getBoundingClientRect()), pillRect: (r => [r.x, r.y, r.width, r.height].map(Math.round))(document.getElementById('find-talk-pill').getBoundingClientRect()) }));
  const iFold = lines.length; await tap(pg, '#find-talk-s-audio', '4 tap Audio only'); await waitLine(/§FIND_TALK size open→audio/, iFold, 5000); await sleep(300);
  await fact('audio_only', () => { const q = s => document.querySelector(s), vis = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
    return { size: window.__findTalk.size(), visible: window.__findTalk.visible(), panel: vis(q('#find-panel')), pill: vis(q('#find-talk-pill')), row: vis(q('#find-talk-row')), float: vis(q('#find-talk-float')), dot: vis(q('#find-talk-dot')), dotRect: (r => [r.x, r.y, r.width, r.height].map(Math.round))(q('#find-talk-dot').getBoundingClientRect()) }; });
  a = await walkOf(iEnd1);
  // beat 5: one more question, answered aloud with the panel folded
  j = await say(pg, Q3, { walkAsk: a >= 0 ? a : null, after: Date.now() }); const iAns3 = await waitLine(/§FIND_TALK (ask|refuse) /, j, 20000); S('§FILM_FACT answer3 ' + (iAns3 >= 0 ? lines[iAns3].text : 'NONE'));
  await waitLine(/§FILM_TTS end "(?!Do you|Here)/, j, 15000); await sleep(2500);   // the page stays alive 2.5 s after the footage so the screencast file runs past the last frame the film uses
  await fact('audio_only_end', () => { const q = s => document.querySelector(s), vis = e => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; return { panel: vis(q('#find-panel')), pill: vis(q('#find-talk-pill')), dot: vis(q('#find-talk-dot')) }; });
  S('§FILM_SHOT end of the footage'); const tEnd = Date.now(); S('§FILM_SYNC footage_end_ms=' + tEnd + ' footage_s=' + ((tEnd - K.T.t0) / 1000).toFixed(3), 1);
  await K.finish({ pages: { v: pg }, segments: [{ page: 'v', ...seg, end: tEnd }] });
})().catch(e => { console.log('§FILM_TAKE FATAL ' + (e && e.stack || e)); if (K) K.dump(); process.exit(1); });
