// ⚠ DO NOT REMOVE — Scope: the TAKE of Film B "From building to Project Order, by voice" (prompts/FILM_NL_TALKBOX.md PART 6). Drives the REAL viewer (HHS Office, the public sample) and the REAL ERP (GardenWorld demo, GardenAdmin), one browser context
//   (the viewer and the ERP share an origin, hence the OPFS store the push writes and the ERP overlays on boot), headless, software GL. READ <out>/take.log AFTER EVERY RUN — the exit code is not evidence.
//   Every name / number the film shows or says comes from this log (§FIND_TALK / §NL_VOICE / §PROJ_PUSH / §IDEMPIERE-* / §FILM_FACT), never the storyboard.
//   ERP route chosen: the push's own "open ↗" link (PR #3767: a device that is already signed in lands on the order WITHOUT a login). Its sign-in is done once in an UNFILMED pre-roll of the same browser profile.
// Run: node take_b.js <outDir> [durations.json]
'use strict';
const C = require('./common.js'), { open, sleep } = C;
const DB = 'buildings/HHS_Office_Federated_extracted.db', CAT = process.env.CAT || 'Level 1', SEND = 'send to ERP';
let K = null;
(async () => {
  K = await open(process.argv[2] || 'take_b_out', process.argv[3]); const { S, lines, waitLine, say, tap, rectOf } = K;
  // pre-roll 1 (NOT filmed): the ERP is signed in once in this browser profile (GardenAdmin), then closed — the device is "already signed in"
  const e0 = await K.ctx.newPage(); K.watch(e0, 'e0');
  await e0.goto(K.origin + '/erp/idempiere.html?seed=ad_seed.db&login=GardenAdmin', { waitUntil: 'domcontentloaded', timeout: 120000 });
  S('§FILM_FACT preroll_signin ' + JSON.stringify(await waitLine(/§UDP8-SESSION open/, 0, 120000).then(i => i >= 0 ? lines[i].text.slice(0, 160) : 'NO SESSION LINE'))); await sleep(2500); await e0.close();
  // pre-roll 2 (NOT filmed): the viewer, Find ▸ Ask opened once (mounts the Talk row), Talk tapped twice (loads the voice code), the bands warmed, then Find folded to its Talk pill
  const pg = await K.ctx.newPage(); K.watch(pg, 'v');
  await pg.goto(K.origin + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 3000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!window.__findTalk && !!document.getElementById('find-talk-pill'))); i++) await sleep(200); await sleep(1500);
  await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && !(await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100); await sleep(800);
  await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && (await pg.evaluate(() => window.__stub.listening)); i++) await sleep(100);
  { let n = -1, quiet = 0; for (let i = 0; i < 400 && quiet < 4000; i++) { const c = lines.filter(l => /§FIND_TALK band /.test(l.text)).length; if (c === n) quiet += 100; else { n = c; quiet = 0; } await sleep(100); } S('§FILM_FACT preroll_bands ' + n); }
  // warm the cost (NOT filmed): the app reads the cost precision once per currency — a COLD first storey took 52 s here and was said WITHOUT its cost (the app's own 30 s limit); a warm one says it. So "Level 1" then "Level 2" are selected once, unfilmed; the filmed "Level 1" then switches from Level 2.
  for (const c of ['Level 1', 'Level 2']) { const r = await pg.evaluate(t => window.__findTalk.facade.ask(t).then(x => x && x.text), c); S('§FILM_FACT preroll_category ' + JSON.stringify([c, r])); }
  await pg.evaluate(() => window.__findTalk.setSize('pill', 'preroll')); await sleep(1500);
  const mk = await K.marker(pg, 'v'); K.T.t0 = mk.t0; S('§FILM_SYNC page=v node_on_ms=' + mk.on + ' node_off_ms=' + mk.off + ' footage_t0_ms=' + K.T.t0, 1);
  const fact = async (k, f, p) => S('§FILM_FACT ' + k + ' ' + JSON.stringify(await (p || pg).evaluate(f)));
  await pg.mouse.move(600, 300);
  S('§FILM_SHOT 0 the viewer, HHS Office; Find is folded to its Talk pill (top right)'); await sleep(700);
  await fact('start_state', () => ({ size: window.__findTalk.size(), visible: window.__findTalk.visible(), building: APP.activeBuilding }));
  // beat 1: one tap on Talk, "Menu"
  await tap(pg, '#find-talk-pill', '1 tap Talk (the pill)'); await waitLine(/§FIND_TALK pill tap -> start/, 0, 8000);
  let j = await say(pg, 'Menu'); await waitLine(/§FILM_TTS end "Here is the menu\./, j, 30000);
  const walkOf = async from => { const a = await waitLine(/§NL_VOICE walk ask \d+\//, from, 30000); if (a >= 0) S('§FILM_SHOT the app offers: ' + lines[a].text); return a; };
  await walkOf(j);
  // beat 2: a storey by voice → Find selects it (the tap on its row) → the cost bar → Talk reads the bar
  j = await say(pg, CAT); const iCat = await waitLine(/§FIND_TALK category /, j, 60000); S('§FILM_FACT category ' + (iCat >= 0 ? lines[iCat].text : 'NONE')); if (iCat < 0 || !/-> "[^"]*cost USD/.test(lines[iCat].text)) K.BAD.push('the category sentence carries no cost (the bar was not final within 30 s: a loaded machine) -> TAKE REJECTED');
  const iEnd = await waitLine(/§FILM_TTS end "(?!Do you|Here)/, j, 30000);
  const bar = await pg.evaluate(() => ({ text: (document.getElementById('find-selected-text') || {}).textContent, cost: (document.getElementById('find-selected-cost') || {}).textContent, btn: (document.getElementById('find-erp-btn') || {}).textContent })); S('§FILM_FACT bar ' + JSON.stringify(bar));
  await walkOf(iEnd);
  // beat 3: "send to ERP" → the gate → "yes" → the push (0 pushes before the yes)
  const nPush = () => lines.filter(l => /§PROJ_PUSH project=/.test(l.text)).length; S('§FILM_FACT pushes_before ' + nPush());
  j = await say(pg, SEND); const iGate = await waitLine(/§FILM_TTS end "Say yes to run/, j, 30000); S('§FILM_FACT pushes_at_gate ' + nPush());
  j = await say(pg, 'yes'); await waitLine(/§FIND_TALK push /, j, 90000); const iR = await waitLine(/§FILM_TTS end "Project Order/, j, 60000); S('§FILM_FACT pushes_after ' + nPush());
  const link = await pg.evaluate(() => { const a = document.getElementById('find-erp-open'); return a ? { shown: getComputedStyle(a).display !== 'none', text: a.textContent, href: a.getAttribute('href'), target: a.target } : null; }); S('§FILM_FACT link ' + JSON.stringify(link)); if (!link || !link.shown) { K.BAD.push('the push did not report (no open link) -> TAKE REJECTED'); await K.finish({ pages: { v: pg }, segments: {} }); return; }
  // beat 4: the person taps the push's own "open ↗" link; the ERP opens in a new tab and lands on the order (the device is signed in)
  S('§FILM_FACT link_hit ' + JSON.stringify(await pg.evaluate(() => { const a = document.getElementById('find-erp-open'), r = a.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { rect: [r.x, r.y, r.width, r.height].map(Math.round), hit: e && (e.id || e.tagName), isLink: e === a || a.contains(e), vw: innerWidth, vh: innerHeight }; })));
  const popP = K.ctx.waitForEvent('page', { timeout: 30000 }); await tap(pg, '#find-erp-open', '4 tap open ↗ (the push\'s own link)'); const iTap = lines.length - 1;
  const ep = await popP; K.watch(ep, 'p'); S('§FILM_FACT popup_url ' + JSON.stringify(ep.url().replace(/^https?:\/\/[^/]+/, '')));
  const iLand = await waitLine(/§IDEMPIERE-DEEPLINK record=|§IDEMPIERE-DEEPLINK landed/, iTap, 120000); S('§FILM_FACT landed ' + (iLand >= 0 ? lines[iLand].text : 'NONE'));
  const iDev = lines.findIndex(l => /§IDEMPIERE-DEVICELOGIN/.test(l.text)); S('§FILM_FACT devicelogin ' + (iDev >= 0 ? lines[iDev].text : 'NONE'));
  await ep.waitForFunction(() => window.APP && window.APP.roleId != null && document.querySelector('#idmp-tree .idmp-row'), null, { timeout: 120000 }).catch(() => {}); await sleep(2500);
  await fact('erp_state', () => { const st = window.__idmpHowto && window.__idmpHowto.state ? window.__idmpHowto.state() : null; let row = null; try { const r = window.__idmpDb.exec("SELECT C_Project_ID, Value, Name FROM C_Project WHERE C_Project_ID=" + (st && st.key)); row = r.length ? r[0].values[0] : null; } catch (e) { row = 'err ' + e.message; }
    return { login: getComputedStyle(document.getElementById('idmp-login')).display, role: window.APP && window.APP.roleId, state: st, row: row, url: location.href.replace(/^https?:\/\/[^/]+/, '') }; }, ep);
  const mk2 = await K.marker(ep, 'p'); S('§FILM_SYNC page=p node_on_ms=' + mk2.on + ' node_off_ms=' + mk2.off + ' page_t0_ms=' + mk2.t0, 1);
  S('§FILM_SHOT the ERP, on the order'); await sleep(2300 + 2500);   // + 2.5 s: the screencast file runs past the last frame the film uses
  S('§FILM_SHOT end of the footage'); const tEnd = Date.now(), t1 = (Date.now() - K.T.t0) / 1000; S('§FILM_SYNC footage_end_ms=' + tEnd, 1);
  await K.finish({ pages: { v: pg, p: ep }, segments: { v: { on: mk.on, off: mk.off, t0: mk.t0 }, p: { on: mk2.on, off: mk2.off, t0: mk2.t0 } } });
})().catch(e => { console.log('§FILM_TAKE FATAL ' + (e && e.stack || e)); if (K) K.dump(); process.exit(1); });
