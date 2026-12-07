// ⚠ DO NOT REMOVE — PROBE P-MENU-ROUND (the REAL page, not a unit witness) for prompts/NLP_GUIDED_CATEGORIES.md "Menu opening round — build spec (2026-12-07, written BEFORE code)". READ ITS OUTPUT (and viewer/tests/probe_menu_round.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: W-MENU-ROUND judges the facade over a stub; this judges that the REAL viewer (HHS Office) follows it. Saying "Menu" must make the page say "Menu." and then offer, one at a time,
//   "Do you want to find something?" (NOT an element question), the opening table in the owner's order (an item whose pill is absent on this platform is skipped and logged — the walk pill is phone-only, so on this desktop
//   page it is skipped), then the rest of the rail in the rail's OWN on-screen order (read here from the DOM buttons' order, independent of the page's code), then "That was the last one."; "yes" runs the pill's own handler
//   (fly -> A.flyActive, measure -> A.measureActive, find -> Find open in Ask mode with its element questions offered, clash analysis -> the Clash Matrix on its first clash then "Do you want to walk there?", share -> "Say yes to run Share" and
//   0 shares until the second yes); the recogniser's words at the Menu moment are a subset of an ordinary walk's.
// RUN: node viewer/tests/probe_menu_round.js   (headless Chromium, SOFTWARE GL only (swiftshader), service worker blocked, never headed, never the GPU. The page's voice = the documented test seam window.__findTalkTest, as P-NL-CLASHLIST.)
//   MUT (served-source mutants; each must make its check FAIL): elementsFirst · orderBroken · menuNoRun · menuNoGate
// VERDICT: §P-MENU-ROUND checks=<n> fail=<n> red=<k>/4 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_menu_round.log'), out = [];
let MUT = null, MUTAPPLIED = false; const MUTS = {
  elementsFirst: [["if (menuOn && o.mut !== 'elementsFirst') {", "if (false) {"]],
  orderBroken: [["open = MENU_OPEN.slice(); if (o.mut === 'orderBroken') open.reverse();", "open = MENU_OPEN.slice(); open.reverse();"]],
  menuNoRun: [["(o.menuRun ? await o.menuRun(id) : { ok: false })", "{ ok: true }"]],
  menuNoGate: [["if (m.consequence === 'final' && armed !== low(q) && o.mut !== 'menuNoGate')", "if (false)"], ["gate: e.consequence === 'final' && o.mut !== 'menuNoGate'", "gate: false"]] };
const OPEN = [['find', 'Do you want to find something?'], ['walk', 'Do you want to walk the site?'], ['fly', 'Do you want to take a fly tour?'], ['measure', 'Do you want to measure?'], ['clash', 'Do you want to do clash analysis?'], ['xray', 'Do you want to see through walls?'], ['issues', 'Do you want to log an issue?'], ['share', 'Do you want to share?']];   // the owner's words, 2026-12-07
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, checks = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); return ok; };
const INIT = () => {
  window.__said = []; window.__stub = { cb: null }; window.__shares = [];
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async p => { window.__phr = p; }, level: () => 0.5 } };
  Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
  Object.defineProperty(navigator, 'share', { value: d => { window.__shares.push({ title: d.title }); return Promise.resolve(); }, configurable: true });
};
async function open(srv, br, o, mut) {
  MUT = mut; MUTAPPLIED = false; const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§FIND_TALK|§NL_VOICE (confirm|walk)|§SHARE/.test(t)) logs.push(t); }); pg.on('dialog', d => d.dismiss());
  await pg.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 3000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.click('#find-mode-ask'); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
  await pg.click('#find-talk-pill'); for (let i = 0; i < 100 && !(await pg.evaluate(() => !!(window.__stub && window.__stub.cb))); i++) await sleep(100);
  const hear = t => pg.evaluate(t2 => window.__stub.cb.final(t2), t), said = () => pg.evaluate(() => window.__said.slice()), clear = () => pg.evaluate(() => { window.__said.length = 0; });
  const offers = async () => (await said()).filter(l => /^Do you want|^That was the last one/.test(l));
  const waitOffers = async n => { for (let i = 0; i < (mut ? 100 : 600); i++) { if ((await offers()).length >= n) return true; await sleep(100); } return false; };
  const phr = () => pg.evaluate(() => (window.__phr || []).slice());
  // advance the chain to the offer with this line (from a fresh "Menu")
  const menuTo = async line => { await clear(); await hear('menu'); await waitOffers(1); for (let i = 0; i < 40; i++) { const o2 = await offers(); if (o2[o2.length - 1] === line) return true; if (/last one/.test(o2[o2.length - 1] || '')) return false; await hear('next'); await waitOffers(o2.length + 1); } return false; };
  return { ctx, pg, errs, logs, hear, said, clear, offers, waitOffers, phr, menuTo };
}
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } if (MUT && /\/viewer\/find_talk\.js$/.test(p)) { const src = String(b), t = MUTS[MUT].reduce((a, [x, y]) => a.replace(x, y), src); MUTAPPLIED = t !== src; b = Buffer.from(t); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  // the page's own facts, read independently of find_talk.js: which opening pills exist on this platform; the rail's on-screen order (DOM order of the visible pill buttons)
  const facts = pg => pg.evaluate(ids => { const acts = window._mainPillActions || [], mob = !!window._isMobile, has = id => { const a = acts.filter(x => x.id === id)[0]; return !!(a && typeof a.fn === 'function' && !((a.platform === 'mobile' && !mob) || (a.platform === 'desktop' && mob))); };
    const btns = [...document.querySelectorAll('button[id^="pill-"]')].filter(b => b.offsetParent !== null || getComputedStyle(b).display !== 'none').filter(b => acts.some(a => 'pill-' + a.id === b.id));
    return { open: ids.map(i => [i, has(i)]), rail: btns.map(b => ({ id: b.id.slice(5), title: acts.filter(a => 'pill-' + a.id === b.id)[0].name || b.title })),   // the name the pill registry gives it (the tooltip title can be longer: 4D Window — tap to generate a programme)
      mobile: mob }; }, OPEN.map(x => x[0]));

  // ── the scenario ──
  const A = await open(srv, br, o, null), F = await facts(A.pg);
  const wantOpen = OPEN.filter(([id], i) => F.open[i][1]).map(x => x[1]), skipped = OPEN.filter(([id], i) => !F.open[i][1]).map(x => x[0]);
  const COVER = ['navigate', 'inspect'];   // the drawers whose items the opening round offered (panels.js _drawerIds: navigate holds find/walk/fly, inspect holds measure/clash/xray/issues)
  const second = F.rail.filter(r => COVER.indexOf(r.id) < 0 && !OPEN.some(x => x[0] === r.id));
  const wantSecond = second.map(r => r.id === 'save' ? 'Do you want to save?' : r.id === 'open' ? 'Do you want to open a file?' : 'Do you want to open ' + r.title.replace(/\s*\/\s*/g, ' and ') + '?');   // layers build 2026-12-07: the pill by its own name, a slash read "and"
  S('§PROBE page mobile=' + F.mobile + ' opening-present=' + JSON.stringify(F.open.filter(x => x[1]).map(x => x[0])) + ' skipped=' + JSON.stringify(skipped) + ' rail(DOM order)=' + JSON.stringify(F.rail.map(r => r.id)) + ' second-round ids=' + JSON.stringify(second.map(r => r.id)));
  // baseline vocabulary: an ordinary walk (after an element question)
  await A.clear(); await A.hear('how many doors'); await A.waitOffers(1); await sleep(300); const base = await A.phr();
  // 1: "Menu"
  await A.clear(); await A.hear('menu'); await A.waitOffers(1); await sleep(300); const s1 = await A.said(), menuPhr = await A.phr(), o1 = await A.offers();
  ck('P1', s1[0] === 'Menu.' && o1[0] === 'Do you want to find something?' && !s1.some(l => /^Do you want to ask/.test(l)), '"Menu" -> said ' + JSON.stringify(s1.slice(0, 3)) + ' (first offer is the find line, no element question)');
  // 2: the whole chain with "next"
  for (let i = 0; i < 40; i++) { const o2 = await A.offers(); if (/last one/.test(o2[o2.length - 1] || '')) break; await A.hear('next'); await A.waitOffers(o2.length + 1); }
  const all = await A.offers(), want = wantOpen.concat(wantSecond, ['That was the last one.']);
  ck('P2', JSON.stringify(all) === JSON.stringify(want) && !(await A.said()).includes('More?'), 'chain = ' + all.length + ' lines, expected ' + want.length + ' (opening ' + wantOpen.length + ' of 8, skipped ' + JSON.stringify(skipped) + ' · second round from the rail DOM order ' + wantSecond.length + ') ' + (JSON.stringify(all) === JSON.stringify(want) ? '' : 'GOT ' + JSON.stringify(all) + ' WANT ' + JSON.stringify(want)));
  ck('P3', skipped.length === 0 ? true : A.logs.some(l => new RegExp('§FIND_TALK menu skip ' + skipped[0] + ' reason=').test(l)), 'absent features skipped AND logged: ' + JSON.stringify(A.logs.filter(l => /menu skip/.test(l))));
  // 12: vocabulary
  const bset = new Set(base.map(x => x.toLowerCase())), extra = menuPhr.filter(p => !bset.has(p.toLowerCase()));
  S('§P-MENU-ROUND VOCAB menu-moment=' + menuPhr.length + ' ordinary-walk-moment=' + base.length + ' extra-over-walk=' + JSON.stringify(extra) + ' menu-words=' + JSON.stringify(menuPhr.map(x => x.toLowerCase()).sort()));
  ck('P4', menuPhr.length > 0 && extra.length === 0 && menuPhr.length <= base.length && !menuPhr.some(p => /number|^(zero|one|two|three|four|five|six|seven|eight|nine)$/i.test(p)) && ['yes', 'no', 'next', 'stop'].every(w => menuPhr.indexOf(w) >= 0), 'recogniser words at the Menu moment: ' + menuPhr.length + ' <= the ordinary walk\'s ' + base.length + ', none beyond it (' + JSON.stringify(extra) + '), no number word');
  // 5: yes on clash analysis
  { const ok = await A.menuTo('Do you want to do clash analysis?'); const n0 = (await A.offers()).length; await A.hear('yes'); for (let i = 0; i < 600 && !(await A.said()).some(l => /Clash 1 of/.test(l)); i++) await sleep(100);
    await A.waitOffers(n0 + 1); const st = await A.pg.evaluate(() => { const a = window.APP, rows = a._clashListDiv ? [...a._clashListDiv.querySelectorAll('[data-clash-idx]')].map(e => +e.getAttribute('data-clash-idx')) : []; return { matrix: !!a._clashMatrixDiv, rows: rows.length, first: rows[0], idx: a._currentClashViewIdx }; }), oo = await A.offers();
    ck('P5', ok && st.matrix && st.rows > 0 && st.idx === st.first && (await A.said()).some(l => /Clash 1 of \d+/.test(l)) && oo[oo.length - 1] === 'Do you want to walk there?', '"yes" on clash analysis: the viewer\'s Clash Matrix is open (' + st.matrix + '), its list has ' + st.rows + ' rows, framed row ' + st.idx + ' == first ' + st.first + ', next offer ' + JSON.stringify(oo[oo.length - 1])); }
  // 6: yes on find
  { const ok = await A.menuTo('Do you want to find something?'); await A.hear('yes'); await A.waitOffers(2); await sleep(300); const oo = await A.offers(), ask = await A.pg.evaluate(() => !!(window.APP.askIsActive && window.APP.askIsActive()));
    ck('P6', ok && /^Do you want to ask: /.test(oo[oo.length - 1]) && ask, '"yes" on find: Find is open in Ask mode (' + ask + ') and the next offer is its element question ' + JSON.stringify(oo[oo.length - 1])); }
  // 8: yes on a plain feature runs its OWN handler (fly, measure)
  { const ok = await A.menuTo('Do you want to take a fly tour?'); const n0 = (await A.offers()).length; await A.hear('yes'); for (let i = 0; i < 100 && !(await A.pg.evaluate(() => !!window.APP.flyActive)); i++) await sleep(100); const fly = await A.pg.evaluate(() => !!window.APP.flyActive); await sleep(300);
    ck('P7', ok && fly && (await A.offers()).length === n0, '"yes" on fly tour: A.flyActive=' + fly + ' (the pill\'s own toggleFlyAround), no offer after it'); await A.pg.evaluate(() => { if (window.APP.flyActive && typeof window.toggleFlyAround === 'function') window.toggleFlyAround(); }); }
  { const ok = await A.menuTo('Do you want to measure?'); await A.hear('yes'); for (let i = 0; i < 100 && !(await A.pg.evaluate(() => !!window.APP.measureActive)); i++) await sleep(100); const me = await A.pg.evaluate(() => !!window.APP.measureActive);
    ck('P8', ok && me, '"yes" on measure: A.measureActive=' + me); }
  // 9: share behind its gate
  { const ok = await A.menuTo('Do you want to share?'); await A.clear(); await A.hear('yes'); await sleep(600); const g = (await A.said()).includes('Say yes to run Share'), s0 = await A.pg.evaluate(() => window.__shares.length); await A.hear('yes'); for (let i = 0; i < 100 && !(await A.pg.evaluate(() => window.__shares.length)); i++) await sleep(100); const s1b = await A.pg.evaluate(() => window.__shares.length);
    ck('P9', ok && g && s0 === 0 && s1b === 1, '"yes" on share: "Say yes to run Share" said ' + g + ', shares before the second yes ' + s0 + ', after ' + s1b); }
  // 10: stop
  { const ok = await A.menuTo('Do you want to measure?'); await A.hear('stop'); await sleep(300); const w = await A.pg.evaluate(() => !!window.__findTalk.voice().state().walking); ck('P10', ok && !w, '"stop" ends the chain: walking=' + w); }
  ck('P11', A.errs.length === 0, 'page errors: ' + A.errs.length + (A.errs.length ? ' ' + JSON.stringify(A.errs.slice(0, 3)) : ''));
  S('§PROBE lines: ' + A.logs.filter(l => /§FIND_TALK (menu|clash open|gate)/.test(l)).slice(0, 12).join(' | ').slice(0, 1500));
  const errsA = A.errs.length; await A.ctx.close();
  // ── RED CONTROLS on the real page ──
  let red = 0; const res = (name, what, det, why) => { if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT ' + name + ' (' + what + '; applied=' + MUTAPPLIED + '): ' + (det ? 'FAILS as it must — ' : 'did not notice — ') + why); };
  { const M = await open(srv, br, o, 'elementsFirst'); await M.clear(); await M.hear('menu'); await M.waitOffers(1); const o2 = await M.offers(); res('elementsFirst', 'the element questions are offered first', MUTAPPLIED && o2[0] !== 'Do you want to find something?', 'P1: first offer ' + JSON.stringify(o2[0])); await M.ctx.close(); }
  { const M = await open(srv, br, o, 'orderBroken'); await M.clear(); await M.hear('menu'); await M.waitOffers(1); const o2 = await M.offers(); res('orderBroken', 'the opening table reversed', MUTAPPLIED && o2[0] !== wantOpen[0], 'P2: first offer ' + JSON.stringify(o2[0]) + ' vs ' + JSON.stringify(wantOpen[0])); await M.ctx.close(); }
  { const M = await open(srv, br, o, 'menuNoRun'); const ok = await M.menuTo('Do you want to take a fly tour?'); await M.hear('yes'); await sleep(3000); const fly = await M.pg.evaluate(() => !!window.APP.flyActive); res('menuNoRun', '"yes" does not run the feature', MUTAPPLIED && ok && !fly, 'P7: A.flyActive=' + fly); await M.ctx.close(); }
  { const M = await open(srv, br, o, 'menuNoGate'); const ok = await M.menuTo('Do you want to share?'); await M.hear('yes'); await sleep(2500); const s0 = await M.pg.evaluate(() => window.__shares.length); res('menuNoGate', '"yes" on share skips the gate', MUTAPPLIED && ok && s0 > 0, 'P9: shares after ONE yes ' + s0); await M.ctx.close(); }
  MUT = null; const v = checks < 11 || red < 4 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§P-MENU-ROUND checks=' + checks + ' fail=' + fail + ' red=' + red + '/4 opening=' + wantOpen.length + ' second=' + wantSecond.length + ' verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = v === 'PASS' ? 0 : 1;
})().catch(e => { console.log('§P-MENU-ROUND ERROR ' + (e && e.stack || e)); process.exit(2); });
