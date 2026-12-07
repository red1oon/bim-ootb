// ⚠ DO NOT REMOVE — PROBE P-NL-LAYERS (the REAL page, not a unit witness) for prompts/NLP_GUIDED_CATEGORIES.md "Layers you can go back out of" + "Build plan — layers + wording" (2026-12-07, written BEFORE code).
//   READ ITS OUTPUT (and viewer/tests/probe_nl_layers.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: W-NL-LAYERS judges the facade over a stub (its clash text is the stub's); this judges the REAL viewer (HHS Office): "Menu" -> "Menu."; "yes" on clash analysis -> a line that NAMES
//   the layer ("Clash analysis. … Clash 1 of N: …", N = the clash list's own DOM rows); "next" -> "Clash 2 of N: …" (no name again); "no" to "Do you want to walk there?" -> "Go back to clash analysis?";
//   "yes" -> "Clash analysis. Clash 2 of N: …" of the clash framed NOW — the framed row (A._currentClashViewIdx) and the camera position are UNCHANGED (not re-flown); "next" to the end -> "That was the last one."
//   then "Back to Menu?"; "yes" -> "Menu." and the chain resumes AT "Do you want to do clash analysis?". Truth is read from the page's DOM rows, its framed index and its camera, never from find_talk.js.
// RUN: node viewer/tests/probe_nl_layers.js   (headless Chromium, SOFTWARE GL only (swiftshader), service worker blocked, never headed, never the GPU; the page's voice = the test seam window.__findTalkTest)
//   MUT (served-source mutants; each must make its check FAIL): noRunOut (nl/voice.js: no way-out when a walk runs out) -> Q2 · backAtFirst (the way back re-frames row 1) -> Q3
// VERDICT: §P-NL-LAYERS checks=<n> fail=<n> red=<k>/2 rows=<N> verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_nl_layers.log'), out = [];
let MUT = null, MUTAPPLIED = false; const MUTS = {
  noRunOut: { file: /\/nl\/voice\.js$/, rep: [["core.walkDone && o.mut !== 'noRunOut' ? core.walkDone() : null", 'null']] },
  backAtFirst: { file: /\/viewer\/find_talk\.js$/, rep: [["if (o.mut === 'backAtFirst' && rows.length)", 'if (rows.length)']] } };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, checks = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); return ok; };
const INIT = () => {
  window.__said = []; window.__stub = { cb: null };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async p => { window.__phr = p; }, level: () => 0.5 } };
};
async function open(srv, br, o, mut) {
  MUT = mut; MUTAPPLIED = false; const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§FIND_TALK|§NL_VOICE (walk|miss)/.test(t)) logs.push(t); }); pg.on('dialog', d => d.dismiss());
  await pg.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 3000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.click('#find-mode-ask'); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
  await pg.click('#find-talk-pill'); for (let i = 0; i < 100 && !(await pg.evaluate(() => !!(window.__stub && window.__stub.cb))); i++) await sleep(100);
  const hear = t => pg.evaluate(t2 => window.__stub.cb.final(t2), t), said = () => pg.evaluate(() => window.__said.slice());
  const waitSaid = async (re, from, ms) => { for (let i = 0; i < (ms || 60000) / 100; i++) { const s = (await said()).slice(from || 0); const hit = s.find(l => re.test(l)); if (hit) return hit; await sleep(100); } return null; };
  const page = () => pg.evaluate(() => { const a = window.APP, rows = a._clashListDiv ? [...a._clashListDiv.querySelectorAll('[data-clash-idx]')].map(e => +e.getAttribute('data-clash-idx')) : [], c = a.camera;
    return { rows, idx: a._currentClashViewIdx, cam: c ? [c.position.x, c.position.y, c.position.z].map(v => +v.toFixed(3)) : null, depth: window.__findTalk.facade.layers().length, walking: !!window.__findTalk.voice().state().walking }; });
  const menuTo = async line => { await hear('menu'); await waitSaid(/^Do you want/, 0, 30000); for (let i = 0; i < 40; i++) { const s = await said(); if (s[s.length - 1] === line) return true; if (/last one/.test(s[s.length - 1] || '')) return false; const n = s.length; await hear('next'); await waitSaid(/^Do you want|last one/, n, 20000); } return false; };
  return { ctx, pg, errs, logs, hear, said, waitSaid, page, menuTo };
}
const camStill = (a, b) => a && b && a.every((v, i) => Math.abs(v - b[i]) < 1e-3);
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } const M = MUT && MUTS[MUT]; if (M && M.file.test(p)) { const src = String(b), t = M.rep.reduce((a, [x, y]) => a.replace(x, y), src); MUTAPPLIED = t !== src; b = Buffer.from(t); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  // the path up to "Clash 2 of N" (shared by the clean run and both mutants)
  async function toSecond(A) {
    const ok = await A.menuTo('Do you want to do clash analysis?'); const n0 = (await A.said()).length; await A.hear('yes'); const enter = await A.waitSaid(/Clash 1 of \d+/, n0, 240000); await A.waitSaid(/^Do you want to walk there\?$/, n0, 20000); const p1 = await A.page();
    const n1 = (await A.said()).length; await A.hear('next'); const second = await A.waitSaid(/Clash 2 of \d+/, n1, 30000); await A.waitSaid(/^Do you want to walk there\?$/, n1, 20000); await sleep(1500); const p2 = await A.page();
    return { ok, enter, p1, second, p2 };
  }
  async function goBack(A) { const n = (await A.said()).length; await A.hear('no'); const off = await A.waitSaid(/^Go back to |^Back to Menu\?/, n, 8000); const pb = await A.page(); const n2 = (await A.said()).length; await A.hear('yes'); const back = await A.waitSaid(/^Clash analysis\./, n2, 8000); await sleep(1500); return { off, back, pb, pa: await A.page() }; }
  const A = await open(srv, br, o, null); let N = 0;
  { await A.hear('menu'); const m = await A.waitSaid(/./, 0, 20000); const d = (await A.page()).depth; ck('Q0', m === 'Menu.' && d === 1, '"Menu" -> first line ' + JSON.stringify(m) + ', depth ' + d); }
  const T = await toSecond(A); N = T.p1.rows.length;
  ck('Q1', T.ok && T.enter && T.enter.indexOf('Clash analysis. ') === 0 && new RegExp('Clash 1 of ' + N + ':').test(T.enter) && T.p1.idx === T.p1.rows[0] && T.p1.depth === 3 && T.second === 'Clash 2 of ' + N + ': ' + T.second.split(': ').slice(1).join(': ') && T.p2.idx === T.p2.rows[1],
    'entering names the layer: ' + JSON.stringify(T.enter) + ' (DOM rows ' + N + ', framed ' + T.p1.idx + ' == first ' + T.p1.rows[0] + ', depth ' + T.p1.depth + ') · "next" -> ' + JSON.stringify(T.second) + ' (no name again), framed ' + T.p2.idx + ' == row 2 ' + T.p2.rows[1]);
  const B = await goBack(A);
  ck('Q2', B.off === 'Go back to clash analysis?', '"no" to "Do you want to walk there?" -> ' + JSON.stringify(B.off));
  ck('Q3', B.back === 'Clash analysis. Clash 2 of ' + N + ': ' + T.second.split(': ').slice(1).join(': ') && B.pa.idx === T.p2.idx && camStill(B.pb.cam, B.pa.cam) && B.pa.depth === 2 && !B.pa.walking,
    '"yes" -> ' + JSON.stringify(B.back) + ' · framed ' + T.p2.idx + ' -> ' + B.pa.idx + ' · camera ' + JSON.stringify(B.pb.cam) + ' -> ' + JSON.stringify(B.pa.cam) + ' (not re-flown) · depth ' + B.pa.depth + ' · walking ' + B.pa.walking);
  // to the end of the list
  { let last = null; for (let i = 0; i < N + 2 && !last; i++) { const n = (await A.said()).length; await A.hear('next'); const l = await A.waitSaid(/Clash \d+ of|That was the last one\./, n, 30000); if (l === 'That was the last one.') last = n; }
    const off = last != null ? await A.waitSaid(/^Back to Menu\?$|^Go back to /, last, 8000) : null; const n2 = (await A.said()).length; await A.hear('yes'); const m = await A.waitSaid(/^Menu\.$/, n2, 8000), q = await A.waitSaid(/^Do you want /, n2, 8000), d = (await A.page()).depth;
    ck('Q4', last != null && off === 'Back to Menu?' && m === 'Menu.' && q === 'Do you want to do clash analysis?' && d === 1, 'past the last of ' + N + ': "That was the last one." then ' + JSON.stringify(off) + ' · "yes" -> ' + JSON.stringify(m) + ' then ' + JSON.stringify(q) + ' (the item it was on) · depth ' + d); }
  ck('Q5', A.errs.length === 0, 'page errors: ' + A.errs.length + (A.errs.length ? ' ' + JSON.stringify(A.errs.slice(0, 3)) : ''));
  S('§PROBE lines: ' + A.logs.filter(l => /§FIND_TALK (layer|offer|clash open)|§NL_VOICE walk way-out/.test(l)).slice(0, 16).join(' | ').slice(0, 1800));
  await A.ctx.close();
  // ── RED CONTROLS on the real page ──
  let red = 0; const res = (name, det, why) => { if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT ' + name + ' (applied=' + MUTAPPLIED + '): ' + (det ? 'FAILS as it must — ' : 'did not notice — ') + why); };
  { const M = await open(srv, br, o, 'noRunOut'); await toSecond(M); const b = await goBack(M); res('noRunOut', MUTAPPLIED && b.off !== 'Go back to clash analysis?', 'Q2: after "no" said ' + JSON.stringify(b.off)); await M.ctx.close(); }
  { const M = await open(srv, br, o, 'backAtFirst'); const t = await toSecond(M); const b = await goBack(M); res('backAtFirst', MUTAPPLIED && !(b.back === 'Clash analysis. Clash 2 of ' + N + ': ' + t.second.split(': ').slice(1).join(': ') && b.pa.idx === t.p2.idx), 'Q3: "yes" said ' + JSON.stringify(b.back) + ', framed ' + b.pa.idx + ' (was ' + t.p2.idx + ')'); await M.ctx.close(); }
  MUT = null; const v = checks < 6 || red < 2 || N === 0 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§P-NL-LAYERS checks=' + checks + ' fail=' + fail + ' red=' + red + '/2 rows=' + N + ' verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = v === 'PASS' ? 0 : 1;
})().catch(e => { console.log('§P-NL-LAYERS ERROR ' + (e && e.stack || e)); process.exit(2); });
