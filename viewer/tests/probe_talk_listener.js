// ⚠ DO NOT REMOVE — PROBE P-TALK-LISTENER (the REAL pages) for prompts/NLP_GUIDED_CATEGORIES.md "Talk default ON on a phone + Please wait" item 7. READ ITS OUTPUT (and viewer/tests/probe_talk_listener.log); the exit code is not evidence.
// OWNER 2026-12-07: "Yes fix item 1 too, only the touched window listens." ISSUE: two windows of this origin could BOTH have Talk listening; one spoken "yes" could act in both (measured before the fix: no focus check, no cross-tab lock).
// TWO real viewer pages (HHS Office) in ONE browser context (same origin = one BroadcastChannel), headless, SOFTWARE GL only, service worker blocked; each with the documented stub-engine seam. Touches are real pointer events (page.mouse).
//   T1 both Talk ON (page 2 started last): page 1 is PAUSED (recogniser released, state 'paused', pill text "Paused" in its open Ask pane), page 2 listens; `§TALK_LISTENER owner=<p2> paused=1 why=start` in page 2
//   T2 the paused page's stub hears "how many doors" -> it runs 0 (no answer card, nothing spoken); the listener runs it (== SQL)
//   T3 "send to ERP" then ONE spoken "yes" fed to BOTH pages -> exactly ONE `§PROJ_PUSH project=` in all (the paused page's gate never opened)
//   T4 a real click in page 1 -> page 1 listens (engine started again), page 2 is paused; the pill / dot of the paused page is never invisible: pill "Paused" visible, and with Find closed the amber dot (.paused) is visible
//   ERP How To page: INCONCLUSIVE here (its page has no stub-engine seam; the shared layer it uses is judged by W-TALK-LISTENER L1-L7 and the ERP's pill wiring by L7)
// RED CONTROLS (a served-file mutant must make ITS check FAIL, else INCONCLUSIVE): noLock (nl/voice.js: a claim pauses nobody) -> T1 · pausedInvisible (find_talk.js: no Paused text, no paused dot) -> T4
// RUN: node viewer/tests/probe_talk_listener.js [nomut]
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_talk_listener.log'), out = [], NOMUT = process.argv.includes('nomut');
let MUT = null, MUTSEEN = false;
const MUTS = {
  noLock: { re: /\/nl\/voice\.js$/, ed: [["if (o.mut !== 'noLock' && pause(m.why))", "if (false)"]] },
  pausedInvisible: { re: /\/viewer\/find_talk\.js$/, ed: [["dot = (!!listening || !!paused) && !pill;", "dot = !!listening && !pill;"], [": paused() ? tr('talk_paused', 'Paused') : 'Talk'", ": 'Talk'"]] } };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, checks = 0, vac = 0; const ck = (id, ok, m, vacuous) => { if (vacuous) { vac++; S('INCONCLUSIVE ' + id + ' ' + m); return false; } checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); return ok; };
const INIT = () => {
  window.__said = []; window.__stub = { listening: false, cb: null, starts: 0 };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; window.__stub.listening = true; window.__stub.starts++; }, stop() { window.__stub.listening = false; }, setPhrases: async () => {}, level: () => 0.5, audioState: () => 'running', resume: async () => {} } };
};
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } if (MUT && MUTS[MUT].re.test(p)) { const src = String(b); b = Buffer.from(MUTS[MUT].ed.reduce((a, [x, y]) => a.replace(x, y), src)); if (b.toString() !== src) MUTSEEN = true; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const origin = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const until = async (pg, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(fn).catch(() => false)) return true; await sleep(150); } return false; };
  async function page(ctx, tag) { const pg = await ctx.newPage(), L = []; pg.on('console', m => { const t = m.text(); if (/§TALK_LISTENER|§PROJ_PUSH project=|§NL_VOICE (paused|resumed)/.test(t)) L.push(tag + ' ' + t); }); pg.on('dialog', d => d.dismiss());
    await pg.goto(origin + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 180000 });
    await until(pg, () => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false), 240000);
    await pg.evaluate(() => APP.openFindPanel('')); await until(pg, () => !!document.getElementById('find-mode-ask'), 90000); await pg.evaluate(() => document.getElementById('find-mode-ask').click()); await until(pg, () => !!window.__findTalk && !!document.getElementById('find-talk-pill'), 60000); await sleep(2500);
    return { pg, L, tag }; }
  const st = h => h.pg.evaluate(() => { const v = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden', V = window.__findTalk.voice(), d = document.getElementById('find-talk-dot'); return { phase: V ? V.state().phase : null, stubOn: window.__stub.listening, starts: window.__stub.starts, said: window.__said.slice(), pillVis: v(document.getElementById('find-talk-pill')), txt: (document.getElementById('find-talk-txt') || {}).textContent, dotVis: v(d), dotPaused: !!d && d.classList.contains('paused'), cards: document.querySelectorAll('.ask-card').length }; });
  async function run() {
    const R = {}, ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await ctx.addInitScript(INIT);
    const p1 = await page(ctx, 'P1'), p2 = await page(ctx, 'P2');   // both loaded FIRST: a window left listening through the other's 40 s load would time out by its own silence rule
    await p1.pg.click('#find-talk-pill'); await until(p1.pg, () => window.__stub.listening === true, 30000); R.p1on = await st(p1); await sleep(300); await p2.pg.click('#find-talk-pill'); await until(p2.pg, () => window.__stub.listening === true, 30000); await sleep(1500); R.t1 = { p1: await st(p1), p2: await st(p2), L: p2.L.concat(p1.L) };
    R.nDoors = await p2.pg.evaluate(() => APP.db.exec("SELECT COUNT(*) FROM elements_meta WHERE ifc_class LIKE '%Door%'")[0].values[0][0]);
    const c1 = R.t1.p1.cards, c2 = R.t1.p2.cards; await p1.pg.evaluate(() => { window.__said.length = 0; return window.__stub.cb.final('how many doors'); }); await p2.pg.evaluate(() => { window.__said.length = 0; return window.__stub.cb.final('how many doors'); }); await sleep(1500);
    R.t2 = { p1: await st(p1), p2: await st(p2), c1, c2 };
    const say = (h, t) => h.pg.evaluate(t2 => { window.__said.length = 0; return window.__stub.cb.final(t2); }, t);
    const lvl = await p2.pg.evaluate(() => (window.__findTalk.facade.flat().filter(t => /^level 1$/i.test(t))[0] || null)); await say(p2, 'stop'); await sleep(300); await say(p2, lvl); await until(p2.pg, () => window.__said.some(x => /elements|cost|selected/.test(x)), 300000); await sleep(800);   // the push needs a selection (a category), as in P-FIND-TALK P11c
    await say(p2, 'stop'); await sleep(300); await say(p1, 'send to ERP'); await say(p2, 'send to ERP'); await sleep(800); const gate = await p2.pg.evaluate(() => window.__said.slice()); await say(p1, 'yes'); await say(p2, 'yes'); await sleep(4000); R.t3 = { gate, push: p1.L.concat(p2.L).filter(l => /§PROJ_PUSH project=/.test(l)), p1said: await p1.pg.evaluate(() => window.__said.slice()), p2said: await p2.pg.evaluate(() => window.__said.slice()) };
    await p1.pg.mouse.click(700, 450); await sleep(1500); R.t4a = { p1: await st(p1), p2: await st(p2) };
    await p2.pg.mouse.click(700, 450); await sleep(1500); await p1.pg.evaluate(() => APP.closeFindPanel()); await sleep(600); R.t4b = { p1: await st(p1), p2: await st(p2), L: p1.L.concat(p2.L) };
    await ctx.close(); return R; }
  const has = (L, re) => L.filter(l => re.test(l));
  const judge = {
    T1: R => { const b = [], t = R.t1; if (!R.p1on || !R.p1on.stubOn) b.push('vacuous: page 1 was not listening before page 2 started'); if (t.p1.phase !== 'paused' || t.p1.stubOn) b.push('page 1 phase ' + t.p1.phase + ' stub listening ' + t.p1.stubOn + ' (want paused / released)'); if (t.p2.phase !== 'listening' || !t.p2.stubOn) b.push('page 2 phase ' + t.p2.phase);
      if (t.p1.txt !== 'Paused') b.push('page 1 pill text ' + t.p1.txt); if (!has(t.L, /P2 §TALK_LISTENER owner=\w+ paused=1 why=start/).length) b.push('no "paused=1 why=start" line in page 2: ' + JSON.stringify(has(t.L, /TALK_LISTENER/))); return b; },
    T2: R => { const b = [], t = R.t2, want = 'There are ' + Number(R.nDoors).toLocaleString('en-US') + ' doors.'; if (t.p1.said.length || t.p1.cards !== t.c1) b.push('the PAUSED page ran the command: said ' + JSON.stringify(t.p1.said) + ' cards ' + t.c1 + '->' + t.p1.cards); if (t.p2.said[0] !== want || t.p2.cards !== t.c2 + 1) b.push('the listener: said ' + JSON.stringify(t.p2.said.slice(0, 1)) + ' (want ' + want + ') cards ' + t.c2 + '->' + t.p2.cards); return b; },
    T3: R => { const b = []; if (R.t3.push.length !== 1) b.push(R.t3.push.length + ' pushes across two windows after ONE spoken yes (want 1): ' + JSON.stringify(R.t3.push)); if (!R.t3.gate.some(x => /Say yes to run/.test(x))) b.push('vacuous: the listener never raised its gate'); if (R.t3.p1said.length) b.push('the paused page spoke ' + JSON.stringify(R.t3.p1said)); return b; },
    T4: R => { const b = [], a = R.t4a, c = R.t4b; if (a.p1.phase !== 'listening' || !a.p1.stubOn || a.p2.phase !== 'paused' || a.p2.stubOn) b.push('after a click in page 1: p1 ' + a.p1.phase + '/' + a.p1.stubOn + ', p2 ' + a.p2.phase + '/' + a.p2.stubOn); if (a.p2.txt !== 'Paused' || !a.p2.pillVis) b.push('paused page 2: pill visible ' + a.p2.pillVis + ' text ' + a.p2.txt);
      if (c.p1.phase !== 'paused') b.push('after a click in page 2, page 1 is ' + c.p1.phase); if (!(c.p1.dotVis && c.p1.dotPaused)) b.push('page 1 paused with Find closed: dot visible ' + c.p1.dotVis + ' paused-style ' + c.p1.dotPaused + ' (a silent window must say why)'); return b; } };
  S('§P-TALK-LISTENER start');
  const R = await run();
  const rep = (id, bad, m) => ck(id, !bad.length, m + (bad.length ? ' · ' + bad.join(' | ') : ''));
  rep('T1', judge.T1(R), 'both Talk ON, page 2 last: page 1 ' + R.t1.p1.phase + ' (stub listening ' + R.t1.p1.stubOn + ', pill "' + R.t1.p1.txt + '"), page 2 ' + R.t1.p2.phase + ' · ' + has(R.t1.L, /TALK_LISTENER/).join(' | '));
  rep('T2', judge.T2(R), 'the same stub "how many doors" fed to both: paused page said ' + JSON.stringify(R.t2.p1.said) + ' cards ' + R.t2.c1 + '->' + R.t2.p1.cards + ' · listener said ' + JSON.stringify(R.t2.p2.said.slice(0, 1)) + ' cards ' + R.t2.c2 + '->' + R.t2.p2.cards);
  rep('T3', judge.T3(R), '"send to ERP" + ONE yes fed to both: pushes ' + R.t3.push.length + ' (paused said ' + JSON.stringify(R.t3.p1said) + ', listener said ' + JSON.stringify(R.t3.p2said.slice(0, 2)) + ')');
  rep('T4', judge.T4(R), 'a real click moves the listener: p1 ' + R.t4a.p1.phase + ', p2 ' + R.t4a.p2.phase + ' pill "' + R.t4a.p2.txt + '" visible ' + R.t4a.p2.pillVis + '; Find closed on the paused page: dot visible ' + R.t4b.p1.dotVis + ' paused-style ' + R.t4b.p1.dotPaused + ' · ' + has(R.t4b.L, /TALK_LISTENER/).slice(-2).join(' | '));
  S('INCONCLUSIVE ERP How To page: no stub-engine seam on the ERP page (the shared layer: W-TALK-LISTENER L1-L7)');
  let redN = 0, red = 0;
  if (!NOMUT) for (const [mut, id, what] of [['noLock', 'T1', 'no lock: both windows listen'], ['pausedInvisible', 'T4', 'the paused pill / dot is invisible']]) { MUT = mut; MUTSEEN = false; redN++; const r = await run(); MUT = null; const bad = judge[id](r); const det = MUTSEEN && bad.length > 0; checks++; if (det) red++; else fail++; S((det ? 'PASS' : 'FAIL') + ' RED ' + id + '-' + mut + ' (' + what + '): mutant applied ' + MUTSEEN + ' · the probe ' + (det ? 'FAILS as it must — ' + bad.slice(0, 2).join(' | ') : 'did NOT detect it')); }
  await br.close(); srv.close();
  const verdict = fail ? 'FAIL' : (vac || red < redN) ? 'INCONCLUSIVE' : 'PASS'; S('§P-TALK-LISTENER checks=' + checks + ' fail=' + fail + ' red=' + red + '/' + redN + ' vacuous=' + vac + ' erp=INCONCLUSIVE verdict=' + verdict); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(fail ? 1 : verdict === 'PASS' ? 0 : 2);
})().catch(e => { console.error(e); fs.writeFileSync(LOG, out.join('\n') + '\n' + String(e && e.stack || e) + '\n'); process.exit(1); });
