// ⚠ DO NOT REMOVE — PROBE P-NL-CLASHLIST (the REAL page, not a unit witness) for prompts/NLP_GUIDED_CATEGORIES.md "G18 (8) build spec 2026-12-07". READ ITS OUTPUT (and viewer/tests/probe_nl_clashlist.log); the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: W-NL-CLASHLIST judges the facade over a stub; this judges that the REAL viewer follows it. Saying "Clash" on the HHS Office building must open the viewer's OWN Clash Matrix, list the
//   first matrix pair that has clashes, and frame the list's FIRST row; "Next" must walk the REAL list rows in DOM order, each framed (the camera target == the overlap centre of THAT pair computed here from SQL bounding
//   boxes, independently of the page); a finger tap on a row moves "Next" too; past the end the line is "That was the last one."; "send" asks "Say yes to run Share" and shares only after "yes".
// RUN: node viewer/tests/probe_nl_clashlist.js   (headless Chromium, SOFTWARE GL only (swiftshader), service worker blocked, never headed, never the GPU. The page's voice = the documented test seam
//   window.__findTalkTest (a stub recogniser engine + a recording speaker), questions fed through voice.js's own final() — the snap -> ask -> say chain is the real one.)
//   Truth: the HHS DB opened by sqlite3 in this process (bounding boxes of the framed pair -> intersection -> centre -> the page's own ifc2three), the clash_rules.json file, the page's [data-pair] cell order.
//   MUT (served-source mutants; each must make its check FAIL): skipRow (Next goes two rows) · wrongCell (the second clash-bearing cell instead of the first)
// VERDICT: §P-NL-CLASHLIST checks=<n> fail=<n> red=<k>/2 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require(os.homedir() + '/bim-ootb/tests/node_modules/playwright');
const ROOT = path.join(__dirname, '..', '..'), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream' };
const DB = 'buildings/HHS_Office_Federated_extracted.db', LOG = path.join(__dirname, 'probe_nl_clashlist.log'), out = [];
const dbFile = (() => { const a = path.join(ROOT, DB); return fs.existsSync(a) && fs.statSync(a).size > 4096 ? a : path.join(os.homedir(), 'bim-ootb', DB); })();
let MUT = null, MUTAPPLIED = false; const MUTS = {
  skipRow: [["else if (i >= 0) pick = rows[i + 1];", "else if (i >= 0) pick = rows[i + 2];"]],
  wrongCell: [["if (n > 0) pick = { cell: cells[k], a: pr[0], b: pr[1], n: n };", "if (n > 0 && k > 0) pick = { cell: cells[k], a: pr[0], b: pr[1], n: n };"]] };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, checks = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); return ok; };
const sql = q => cp.execFileSync('sqlite3', ['-readonly', '-separator', '|', dbFile, q], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim();
const INIT = () => {
  window.__said = []; window.__stub = { cb: null }; window.__shares = [];
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async p => { window.__phr = p; }, level: () => 0.5 } };
  Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
  Object.defineProperty(navigator, 'share', { value: d => { window.__shares.push({ title: d.title, text: d.text, files: (d.files || []).length }); return Promise.resolve(); }, configurable: true });
};
async function scenario(srv, br, o, mut, full) {
  MUT = mut; MUTAPPLIED = false; const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }); await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e.message))); pg.on('console', m => { const t = m.text(); if (/§FIND_TALK|§CLASH_|§SHARE|§NL_VOICE (say|confirm|snap)/.test(t)) logs.push(t); }); pg.on('dialog', d => d.dismiss());
  await pg.goto(o + '/viewer/viewer.html?db=' + DB, { waitUntil: 'domcontentloaded', timeout: 120000 });
  for (let i = 0; i < 3000; i++) { if (await pg.evaluate(() => !!(window.APP && APP.guidMap && Object.keys(APP.guidMap).length > 0 && APP.streaming === false)).catch(() => false)) break; await sleep(100); }
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.click('#find-mode-ask'); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
  await pg.click('#find-talk-pill'); for (let i = 0; i < 100 && !(await pg.evaluate(() => !!(window.__stub && window.__stub.cb))); i++) await sleep(100);
  const say = async t => { await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(t2 => window.__stub.cb.final(t2), t); };
  const waitSaid = async re => { for (let i = 0; i < (mut ? 120 : 1500); i++) { const s = await pg.evaluate(() => window.__said.slice()); if (s.some(x => re.test(x))) return s; await sleep(100); } return await pg.evaluate(() => window.__said.slice()); };
  const state = () => pg.evaluate(() => { const A = window.APP, rows = A._clashListDiv ? [...A._clashListDiv.querySelectorAll('[data-clash-idx]')].map(e => +e.getAttribute('data-clash-idx')) : [], c = (A._currentClashes || [])[A._currentClashViewIdx];
    return { matrix: !!A._clashMatrixDiv, rows, idx: A._currentClashViewIdx, pair: A._currentClashPairLabel, guids: c ? [c[0], c[1]] : null, tgt: A.controls ? [A.controls.target.x, A.controls.target.y, A.controls.target.z] : null, cells: A._clashMatrixDiv ? [...A._clashMatrixDiv.querySelectorAll('[data-pair]')].map(e => e.getAttribute('data-pair')) : [],
      hi: A._clashListDiv && A._currentClashViewIdx != null ? (A._clashListDiv.querySelector('[data-clash-idx="' + A._currentClashViewIdx + '"]') || {}).style && A._clashListDiv.querySelector('[data-clash-idx="' + A._currentClashViewIdx + '"]').style.background : null }; });
  // the independent expectation of the camera target for a framed pair: the intersection of the two SQL bounding boxes -> its centre -> the page's own IFC->scene transform
  const expectTarget = async guids => { const r = sql("SELECT center_x,center_y,center_z,bbox_x,bbox_y,bbox_z FROM element_transforms WHERE guid IN ('" + guids[0] + "','" + guids[1] + "')").split('\n').map(l => l.split('|').map(Number)); if (r.length < 2) return null;
    const b = { x0: Math.max(r[0][0] - r[0][3] / 2, r[1][0] - r[1][3] / 2), x1: Math.min(r[0][0] + r[0][3] / 2, r[1][0] + r[1][3] / 2), y0: Math.max(r[0][1] - r[0][4] / 2, r[1][1] - r[1][4] / 2), y1: Math.min(r[0][1] + r[0][4] / 2, r[1][1] + r[1][4] / 2), z0: Math.max(r[0][2] - r[0][5] / 2, r[1][2] - r[1][5] / 2), z1: Math.min(r[0][2] + r[0][5] / 2, r[1][2] + r[1][5] / 2) };
    const ok = b.x0 < b.x1 && b.y0 < b.y1 && b.z0 < b.z1, p = ok ? [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2] : [(r[0][0] + r[1][0]) / 2, (r[0][1] + r[1][1]) / 2, (r[0][2] + r[1][2]) / 2];
    return { ok, three: await pg.evaluate(q => { const t = APP.ifc2three(q[0], q[1], q[2]); return [t.x, t.y, t.z]; }, p) }; };
  const settle = async want => { let last = null; for (let i = 0; i < 80; i++) { const s = await state(); if (s.tgt && want) { const d = Math.hypot(s.tgt[0] - want[0], s.tgt[1] - want[1], s.tgt[2] - want[2]); last = d; if (d < 1e-3) return d; } await sleep(150); } return last; };
  const R = { errs, logs };
  // "Clash"
  await say('clash'); const said1 = await waitSaid(/^(Architecture|Structure|Electrical|Plumbing|Fire|Mechanical|MEP|[A-Z]+).*Clash 1 of/); await sleep(300);
  const s1 = await state(); R.said1 = said1; R.s1 = s1;
  R.firstCell = s1.cells.map(c => c.split('|')).filter(([a, b]) => { const rules = JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/clash_rules.json'), 'utf8')).clash_rules; return rules.some(r => (r.source.discipline === a && r.target.discipline === b) || (r.source.discipline === b && r.target.discipline === a)); })[0];
  R.exp1 = s1.guids ? await expectTarget(s1.guids) : null; R.d1 = R.exp1 ? await settle(R.exp1.three) : null;
  if (!full) { R.after = await state(); await ctx.close(); return R; }
  // "Next" x3, each against the REAL list rows
  R.steps = []; for (let k = 1; k <= 3; k++) { await say('next'); await waitSaid(new RegExp('Clash ' + (k + 1) + ' of')); const s = await state(), e = s.guids ? await expectTarget(s.guids) : null, d = e ? await settle(e.three) : null; R.steps.push({ k, s, e, d, said: await pg.evaluate(() => window.__said.slice()) }); }
  if (full === 'steps') { await ctx.close(); return R; }
  // a finger tap on row 5 (a real pointer click on the list's own row), then "Next"
  const sT = await state(); R.rows = sT.rows; if (sT.rows.length >= 6) { const tapId = sT.rows[4]; await pg.locator('#clash-list-div [data-clash-idx], [data-clash-idx="' + tapId + '"]').first().scrollIntoViewIfNeeded().catch(() => {}); await pg.locator('[data-clash-idx="' + tapId + '"]').first().click(); await sleep(400); R.tapState = await state(); await say('next'); await waitSaid(/Clash 6 of/); R.afterTapNext = await state(); }
  // the end of the list
  let guard = 0, lastSaid = []; for (; guard < 40; guard++) { await say('next'); await sleep(250); lastSaid = await pg.evaluate(() => window.__said.slice()); if (lastSaid.some(x => /That was the last one\./.test(x))) break; }
  R.end = { guard, lastSaid, s: await state() }; await say('next'); await sleep(300); R.endAgain = await pg.evaluate(() => window.__said.slice());
  // "send" -> gate -> "yes"
  await say('send'); await sleep(500); R.sendSaid = await pg.evaluate(() => window.__said.slice()); R.sharesBefore = await pg.evaluate(() => window.__shares.length);
  await say('yes'); for (let i = 0; i < 100 && !(await pg.evaluate(() => window.__shares.length)); i++) await sleep(100); R.sharesAfter = await pg.evaluate(() => window.__shares.slice());
  R.lines = logs.filter(l => /§FIND_TALK (clash|list|share)|§CLASH_DETAIL|§SHARE/.test(l)).slice(0, 40); await ctx.close(); return R;
}
(async () => {
  const srv = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, p);
    if (/\.db$/.test(p) && (!fs.existsSync(f) || fs.statSync(f).size < 4096)) f = path.join(os.homedir(), 'bim-ootb', p);
    fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } if (MUT && /\/viewer\/find_talk\.js$/.test(p)) { const src = String(b), t = MUTS[MUT].reduce((a, [x, y]) => a.replace(x, y), src); MUTAPPLIED = t !== src; b = Buffer.from(t); }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r)); const o = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const R = await scenario(srv, br, o, null, true);
  const s1 = R.s1; S('§PROBE db=' + path.relative(os.homedir(), dbFile) + ' matrix cells=' + JSON.stringify(s1.cells) + ' pair=' + s1.pair + ' rows=' + s1.rows.length + ' first=' + s1.rows[0] + ' viewIdx=' + s1.idx);
  ck('P1', s1.matrix && s1.rows.length >= 4 && !!R.firstCell && s1.pair === R.firstCell[0] + ' vs ' + R.firstCell[1], '"clash" opened the viewer\'s own matrix (' + s1.matrix + '), its list shows ' + s1.rows.length + ' rows, the pair is "' + s1.pair + '" == the first matrix cell that has a rule ' + JSON.stringify(R.firstCell));
  ck('P2', s1.idx === s1.rows[0] && /\(|rgba/.test(String(s1.hi)) && R.exp1 && R.d1 != null && R.d1 < 1e-3, 'the FIRST row was framed: viewIdx ' + s1.idx + ' == the list\'s own first [data-clash-idx] ' + s1.rows[0] + ', row highlighted ' + JSON.stringify(s1.hi) + ', camera target within ' + (R.d1 == null ? 'n/a' : R.d1.toExponential(2)) + ' of the SQL overlap centre (overlap box ' + (R.exp1 && R.exp1.ok) + ')');
  ck('P3', R.said1.some(x => /Clash 1 of \d+: [a-z ]+ and [a-z ]+\./.test(x)), 'said ' + JSON.stringify(R.said1.slice(-1)));
  const seq = R.steps.map(x => x.s.idx), wantSeq = s1.rows.slice(1, 4);
  ck('P4', JSON.stringify(seq) === JSON.stringify(wantSeq) && R.steps.every(x => x.d != null && x.d < 1e-3 && x.s.guids), '"next" x3 framed rows ' + JSON.stringify(seq) + ' == the list\'s own DOM order ' + JSON.stringify(wantSeq) + '; camera target distances to the SQL overlap centre ' + R.steps.map(x => x.d == null ? 'n/a' : x.d.toExponential(1)).join(' / '));
  ck('P5', R.rows.length >= 6 && R.tapState && R.tapState.idx === R.rows[4] && R.afterTapNext && R.afterTapNext.idx === R.rows[5], 'a finger tap on row ' + (R.rows[4]) + ' set the viewer\'s own current row (' + (R.tapState && R.tapState.idx) + '), then "next" framed ' + (R.afterTapNext && R.afterTapNext.idx) + ' == the row after it ' + R.rows[5]);
  ck('P6', R.end.lastSaid.some(x => /^That was the last one\.$/.test(x)) && R.end.s.idx === R.rows[R.rows.length - 1] && R.endAgain.some(x => /^That was the last one\.$/.test(x)), 'after ' + (R.end.guard + 1) + ' more "next" the line was "That was the last one." with the camera still on the LAST row ' + R.end.s.idx + ' (list has ' + R.rows.length + ' rows); said again: ' + R.endAgain.some(x => /last one/.test(x)));
  ck('P7', R.sendSaid.some(x => /^Say yes to run Share$/.test(x)) && R.sharesBefore === 0 && R.sharesAfter.length === 1 && /^Clash: /.test(R.sharesAfter[0].title || ''), '"send" said ' + JSON.stringify(R.sendSaid.filter(x => /yes/.test(x))) + ', shares before the yes ' + R.sharesBefore + ', after ' + R.sharesAfter.length + ' ' + JSON.stringify(R.sharesAfter.map(x => x.title)));
  ck('P8', R.errs.length === 0, 'page errors: ' + R.errs.length + (R.errs.length ? ' ' + JSON.stringify(R.errs.slice(0, 3)) : ''));
  S('§PROBE lines: ' + R.lines.slice(0, 14).join(' | ').slice(0, 1400));
  // RED CONTROLS on the real page
  let red = 0;
  { const M = await scenario(srv, br, o, 'skipRow', 'steps'), ok = JSON.stringify(M.steps.map(x => x.s.idx)) === JSON.stringify(M.s1.rows.slice(1, 4)), det = MUTAPPLIED && !ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT skipRow (served find_talk.js: Next goes two rows; applied=' + MUTAPPLIED + '): P4 ' + (det ? 'FAILS as it must — framed ' + JSON.stringify(M.steps.map(x => x.s.idx)) + ' vs list ' + JSON.stringify(M.s1.rows.slice(1, 4)) : 'did not notice')); }
  { const M = await scenario(srv, br, o, 'wrongCell', false), ok = M.s1.pair === (M.firstCell || [])[0] + ' vs ' + (M.firstCell || [])[1], det = MUTAPPLIED && !ok; if (det) red++; S((det ? 'PASS' : 'NOT-DETECTED') + ' MUT wrongCell (served find_talk.js: skips the first clash-bearing cell; applied=' + MUTAPPLIED + '): P1 ' + (det ? 'FAILS as it must — listed "' + M.s1.pair + '" vs the first cell ' + JSON.stringify(M.firstCell) : 'did not notice')); }
  MUT = null; const v = checks < 8 || red < 2 ? 'INCONCLUSIVE' : fail ? 'FAIL' : 'PASS';
  S('§P-NL-CLASHLIST checks=' + checks + ' fail=' + fail + ' red=' + red + '/2 verdict=' + v); fs.writeFileSync(LOG, out.join('\n') + '\n'); await br.close(); srv.close(); process.exitCode = v === 'PASS' ? 0 : 1;
})().catch(e => { console.log('§P-NL-CLASHLIST ERROR ' + (e && e.stack || e)); process.exit(2); });
