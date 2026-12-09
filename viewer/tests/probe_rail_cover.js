// ⚠ DO NOT REMOVE — PROBE P-RAIL-COVER (the REAL page, phone context) for prompts/NLP_GUIDED_CATEGORIES.md "Rail fold build spec". READ ITS OUTPUT (and probe_rail_cover.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: on a phone, the Clash Matrix opened from the Menu (Menu ▸ Inspect ▸ Clash Matrix ▸ a cell) leaves the pill rail (+ the Inspect drawer)
//   open over the building, so it covers the walk-there overview and the walk (seen in film PART 9). SIMULATED: the voice's final() (window.__findTalkTest), touch input (CDP). Not measured: a real phone.
// RUN: node viewer/tests/probe_rail_cover.js   (headless Chromium, software GL, service worker blocked; ~5 min). MUTS (served source): noFold -> R2 and R7 must FAIL · noGap -> R4 must FAIL · noJoin -> R9 must FAIL (P4).
// VERDICT: §P-RAIL-COVER checks=<n> fail=<n> red=<k>/4 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_rail_cover.log'), out = [];
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const INIT = () => {
  window.__said = []; window.__stub = { cb: null };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async () => {}, level: () => 0.5 } };
};
const PHONE = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' };
// what the person sees: sample points where the topmost element IS the 3D canvas; and WHO covers the rest (top element's id / nearest id'd ancestor)
const cover = pg => pg.evaluate(() => { const W = innerWidth, H = innerHeight; let free = 0, mid = 0, midN = 0; const by = {};
  const who = e => { for (let x = e; x; x = x.parentElement) { if (x.id) return x.id; } return e ? e.tagName : 'none'; };
  for (let i = 0; i < 40; i++) for (let j = 0; j < 80; j++) { const x = (i + .5) * W / 40, y = (j + .5) * H / 80, e = document.elementFromPoint(x, y), c = e === APP.canvas, m = y > H * .25 && y < H * .75; if (m) midN++; if (c) { free++; if (m) mid++; } else { const k = who(e); by[k] = (by[k] || 0) + 1; } }
  const pill = document.getElementById('mobile-pill'), trg = document.getElementById('mobile-trigger'), dr = document.getElementById('inspect-drawer') || document.querySelector('[id$="inspect-drawer"],[id^="drawer-inspect"]');
  return { free: +(free / 3200).toFixed(3), mid: +(mid / midN).toFixed(3), by, rail: !!(pill && pill.style.display !== 'none' && pill.getBoundingClientRect && [...pill.querySelectorAll('button')].some(b => b.getBoundingClientRect().width > 0)), trigger: !!(trg && trg.getBoundingClientRect().width > 0 && getComputedStyle(trg).display !== 'none'), trgHit: !!trg && (() => { const r = trg.getBoundingClientRect(); const h = r.width ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null; return !!h && (h === trg || trg.contains(h)); })(), drawer: (() => { const d = document.getElementById('inspect-drawer-panel'); return !!d && d.style.display !== 'none' && d.getBoundingClientRect().height > 0; })(), walk: !!APP.walkModeActive, wt: !!APP._walkThere, pending: !!(APP._walkThere && APP._walkThere.pending) }; });
const MUTS = { noFold: { file: '/viewer/find_talk.js', subs: [["po[k] = function () { if (W._caps && W._caps.phone && A.foldRail) A.foldRail('voice-' + k);", "po[k] = function () {"]] },   // P2: the one voice wrapper (it replaced the walk-there call)
  noJoin: { file: '/viewer/find_talk.js', subs: [["if (!voiceOpen && vc && listening()) setTimeout(joinFinger, 0);", ""]] },
  noGap: { file: '/viewer/panels.js', subs: [["'.bim-sheet.bim-peek-min[popover]:popover-open{right:var(--bim-peek-gap,0px)!important;width:auto!important;border-top-right-radius:8px!important}' +", ""]] } };
let MUT = null, MUTAPPLIED = false;
const DESK = { viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' };
async function scenario(br, o, opts, desk) {
  const R = { desk: !!desk }; const ctx = await br.newContext(opts); await ctx.addInitScript(INIT); const pg = await ctx.newPage(), errs = [], logs = [];
  pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => logs.push(m.text()));
  await pg.goto(o + '/viewer/viewer.html?db=' + DB + '&hud=1', { waitUntil: 'domcontentloaded', timeout: 180000 });
  for (let i = 0; i < 1500; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false && APP.hudCue)).catch(() => false)) break; await sleep(200); }
  await sleep(3000);
  // Talk listening first, Find folded to its Talk pill (the film's pre-roll: scripts/film_walk_there_v2/take_walk.js)
  if (!(await pg.evaluate(() => !!window.__stub.cb))) {
    await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
    await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
    await pg.evaluate(() => { if (!window.__stub.cb) document.getElementById('find-talk-pill').click(); }); for (let i = 0; i < 100 && !(await pg.evaluate(() => !!window.__stub.cb)); i++) await sleep(100); }
  if (!desk) { await pg.evaluate(() => window.__findTalk.setSize('pill', 'probe')); await sleep(1500); }
  const say = async t => { await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(t2 => window.__stub.cb.final(t2), t); };
  const waitSaid = async (re, n) => { for (let i = 0; i < (n || 600); i++) { if ((await pg.evaluate(() => window.__said.slice())).some(x => re.test(x))) return true; await sleep(100); } return false; };
  const cdp = await ctx.newCDPSession(pg);
  const tap = async sel => { const b = await pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, sel); if (!b) { S('§TAP missing ' + sel); return false; }
    if (desk) { await pg.mouse.click(b.x, b.y); await sleep(500); return true; }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [b] }); await sleep(40); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(500); return true; };
  // the film's beat 3 first: "clash" by voice (the list rests as one line), then the list closed by finger (beat 4a)
  await say('clash'); await waitSaid(/Clash 1 of/, 1500); await sleep(1500);
  if (!desk) { await say('stop'); await sleep(900);   // the film's beat 3: "stop", the handle pulls all rows up (3a), × closes the list (4a)
    const h = await pg.evaluate(() => { const e = document.querySelector('.bim-peek-handle[data-edge=top]'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    if (h) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [h] }); for (let k = 1; k <= 8; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: h.x, y: h.y - 120 * k / 8 }] }); await sleep(40); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(1200); } else S('§TAP missing peek handle');
    await tap('#clash-list-close'); await sleep(900); }
  R.s0 = await cover(pg);
  if (desk) { await tap('#mobile-trigger'); await sleep(800); } else {
  await tap('#mobile-trigger'); await sleep(500); R.s1 = await cover(pg);
  await tap('#pill-inspect'); await sleep(500); R.s2 = await cover(pg);
  await tap('#drawer-row-clash'); for (let i = 0; i < 300 && !(await pg.evaluate(() => !!document.querySelector('[data-pair]'))); i++) await sleep(200); await sleep(800);
  R.s3 = await cover(pg);
  R.pair = await pg.evaluate(() => { const all = [...document.querySelectorAll('[data-pair]')].map(e => e.getAttribute('data-pair')); return all.indexOf('STR|MEP') >= 0 ? 'STR|MEP' : all[0] || null; });
  await pg.evaluate(() => { window.__said.length = 0; console.log('§PROBE_MARK R9 cell tap'); });
  await tap('[data-pair="' + R.pair + '"]'); for (let i = 0; i < 600 && !(await pg.evaluate(() => !!APP._clashListDiv && !APP._clashListPending && APP._clashListDiv.querySelectorAll('[data-clash-idx]').length > 0)); i++) await sleep(150); await sleep(1000);
  }
  R.s4 = await cover(pg);
  if (!desk) { for (let i = 0; i < 150 && !(await pg.evaluate(() => window.__said.some(x => /walk there/.test(x)))); i++) await sleep(100); R.said9 = await pg.evaluate(() => window.__said.slice()); }   // P4: no word said since the cell tap
  // walk there: the first row with a route (same pick as P-AR-PANELS); "next" by voice first (the film's beat 4 order), then the viewer's own flyToClash offers it, then "yes"
  R.routeRow = await pg.evaluate(async () => { await APP.lazy('gothere'); for (let i = 0; i < APP._currentClashes.length; i++) { const w = await APP.goThereWalk(APP._currentClashes[i]); APP.closeGoThereRoute('probe'); if (w.ok) return i; } return -1; });
  if (R.routeRow >= 0) {
    await say('next'); await waitSaid(/walk there/, 300); await sleep(800);
    R.diagNext = await pg.evaluate(() => ({ said: window.__said.slice(), offer: window.__findTalk.facade.offerNow(), layers: window.__findTalk.facade.layers().map(f => f.id), at: APP._currentClashViewIdx, wrapped: !!APP._flyToClash._talkWrapped }));
    await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(i => APP._flyToClash(i), R.routeRow); R.offered = await waitSaid(/walk there/, 300); R.diagFly = await pg.evaluate(() => ({ said: window.__said.slice(), offer: window.__findTalk.facade.offerNow(), at: APP._currentClashViewIdx }));
    R.s5 = await cover(pg); R.said5 = await pg.evaluate(() => window.__said.slice());
    await say('yes'); for (let i = 0; i < 600 && !(await pg.evaluate(() => !!APP._walkThere)); i++) await sleep(100); await sleep(2500);
    R.s6 = await cover(pg);
    if (!desk) { await say('yes'); for (let i = 0; i < 200 && !(await pg.evaluate(() => APP.walkModeActive)); i++) await sleep(100); await sleep(1500); R.s7 = await cover(pg);
      await tap('#mobile-trigger'); await sleep(900); R.s8 = await cover(pg);
      // P2: the rail open + its Inspect drawer open by finger, then a voice command that acts folds both. "clash" (it acts in any state: opening a drawer by finger here closes the clash list
      //   sheet, which ends the walk there — `§WALK_THERE ended why=dismiss`, so "go" is no longer a command)
      if (!(await cover(pg)).rail) { await tap('#mobile-trigger'); await sleep(900); }   // the rail OPEN first (under noFold it was never folded, so the ⋯ tap above closed it)
      await tap('#pill-inspect'); await sleep(600); R.s9 = await cover(pg); await pg.evaluate(() => console.log('§PROBE_MARK R7 say stop, clash')); await say('stop'); await sleep(600); await say('clash');   /* offers may be running (the walk-there end): a person says stop first (voice rule) */ await waitSaid(/Clash 1 of/, 1500); await sleep(1200); R.s10 = await cover(pg); }
  }
  R.errs = errs; R.applied = MUTAPPLIED; R.lines = logs.filter(l => /§RAIL_FOLD|§PILL open|§DRAWER_ROW|§DRAWER_CLOSE|§WALK_THERE|§PROBE_MARK|§FIND_TALK (clash|offer|layer|menu|walk)|§NL_VOICE (confirm|walk|miss|snap|stop|say|silence)/.test(l)); await ctx.close(); return R;
}
const pills = c => Object.keys((c && c.by) || {}).filter(k => /^pill-/.test(k)).length;
const J = {
  R1: R => [!!R.s4 && R.s4.rail && R.pair === 'STR|MEP', 'after ⋯ ▸ Inspect ▸ Clash Matrix ▸ ' + R.pair + ': rail=' + (R.s4 && R.s4.rail) + ' pill buttons on screen=' + pills(R.s4) + ' free=' + (R.s4 && R.s4.free)],
  R2: R => { const c = R.s6 || {}; return [!!R.s6 && c.wt && c.pending && !c.rail && c.trigger && pills(c) === 0, 'overview: walkThere=' + c.wt + ' pending=' + c.pending + ' rail=' + c.rail + ' ⋯=' + c.trigger + ' pill buttons=' + pills(c) + ' free=' + c.free + ' mid=' + c.mid + ' (offer said=' + JSON.stringify(R.said5) + ')']; },
  R3: R => { const c = R.s7 || {}; return [!!R.s7 && c.walk && !c.rail && pills(c) === 0, 'walking=' + c.walk + ' rail=' + c.rail + ' pill buttons=' + pills(c) + ' free=' + c.free + ' mid=' + c.mid]; },
  R9: R => { const s = R.said9 || [], i = s.findIndex(x => /Clash 1 of \d+/.test(x)), j = s.findIndex(x => /^Do you want to walk there\?$/.test(x)); return [i >= 0 && j > i, 'after the finger cell tap, no word said: ' + JSON.stringify(s)]; },
  R7: R => { const a = R.s9 || {}, b = R.s10 || {}; return [!!R.s9 && a.rail && a.drawer && !!R.s10 && !b.rail && !b.drawer && b.walk, 'walking, ⋯ ▸ Inspect: rail=' + a.rail + ' drawer=' + a.drawer + '; voice "clash": rail=' + b.rail + ' drawer=' + b.drawer + ' walking=' + b.walk]; },
  R4: R => { const c = R.s8 || {}, w = R.s7 || {}; return [!!R.s7 && w.trgHit && !!R.s8 && c.rail && pills(c) > 0, 'while walking the ⋯ takes a tap=' + w.trgHit + '; after the ⋯ tap: rail=' + c.rail + ' pill buttons=' + pills(c)]; } };
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; }
      if (MUT && p === MUTS[MUT].file) { const src = String(b), t = MUTS[MUT].subs.reduce((a, [x, y]) => a.replace(x, () => y), src); MUTAPPLIED = t !== src; b = Buffer.from(t); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  let checks = 0, fail = 0, red = 0, vac = false; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  try {
    const R = await scenario(br, o, PHONE, false);
    ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10'].forEach(k => R[k] && S('§COVER ' + k + ' ' + JSON.stringify(R[k])));
    if (!R.s4 || !R.s4.rail || R.routeRow == null || R.routeRow < 0 || !R.offered) { vac = true; S('§DIAG next=' + JSON.stringify(R.diagNext) + ' fly=' + JSON.stringify(R.diagFly)); S('§P-RAIL-COVER VACUOUS precondition: rail open=' + !!(R.s4 && R.s4.rail) + ' routeRow=' + R.routeRow + ' offered=' + R.offered); }
    for (const k of Object.keys(J)) { let v; try { v = J[k](R); } catch (e) { v = [false, 'not judged: ' + e.message]; } ck(k, v[0], v[1]); }
    let D; try { D = await scenario(br, o, DESK, true); } catch (e) { D = { errs: ['desktop scenario threw: ' + e.message.split('\n')[0]], lines: [] }; } const dc = D.s6 || {}; S('§DIAG desktop next=' + JSON.stringify(D.diagNext) + ' fly=' + JSON.stringify(D.diagFly));
    ck('R5', !!D.s6 && dc.wt && dc.rail && !D.lines.some(l => /§RAIL_FOLD/.test(l)), 'desktop, voice "next" + walk there: walkThere=' + dc.wt + ' rail=' + dc.rail + ' fold lines=' + D.lines.filter(l => /§RAIL_FOLD/.test(l)).length + ' (offered=' + D.offered + ')');
    ck('R6', R.errs.length === 0 && D.errs.length === 0, 'page errors ' + JSON.stringify(R.errs.concat(D.errs).slice(0, 3)));
    (R.lines || []).slice(-80).forEach(l => S('  ' + l));
    for (const [mut, ks] of [['noFold', ['R2', 'R7']], ['noGap', ['R4']], ['noJoin', ['R9']]]) { MUT = mut; MUTAPPLIED = false; const M = await scenario(br, o, PHONE, false); MUT = null;
      for (const k of ks) { let v; try { v = J[k](M); } catch (e) { v = [false, 'threw ' + e.message]; }
        const caught = M.applied && !v[0]; if (caught) red++; S('RED ' + mut + ' applied=' + M.applied + ' ' + k + ' ' + (caught ? 'caught' : 'NOT CAUGHT') + ' :: ' + v[1]); } }
  } catch (e) { S('§PROBE_ERR ' + e.stack); fail++; }
  S('§P-RAIL-COVER checks=' + checks + ' fail=' + fail + ' red=' + red + '/4 verdict=' + (vac || !checks ? 'INCONCLUSIVE' : fail || red < 4 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close();
})();
