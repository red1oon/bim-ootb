// ⚠ DO NOT REMOVE — PROBE P-QR-PRINT (prompts/NLP_GUIDED_CATEGORIES.md "Item 3c"). READ viewer/tests/probe_qr_print.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: W-QR-PRINT judges the fold in node. This judges what the USER gets on the REAL pages (AD-LAYER LAW: witness what the user sees): the twin's Report BUTTON on the
//   window's own tab prints a label per row of that tab whose QR carries that row's id, a window with no print format keeps the button disabled, and the viewer's Print labels button on a real walk-there
//   route prints one label per signpost whose QR carries its GUID. Every QR is DECODED by ZXing (tests/tools/QrDecode.java, legacy's QR stack); the pairing label <-> row is checked against sqlite3 here.
// SIMULATED: nothing (no camera is involved; the labels are read from the page's own <img> data). Headless Chromium, SOFTWARE GL only, service worker blocked, never headed, never the GPU.
//   E1 Warehouse and Locators -> tab Locator: Report enabled -> one .rplabel per row the tab holds (§REPORT_TAB rows=), each decoded QR == an M_Locator_ID and the label's printed Value == that row's Value
//   E2 Request (all) -> Report: decoded == R_Request_UU, DocumentNo printed beside it · E3 the first tab (Warehouse, M_Warehouse: no print format) -> Report disabled
//   V1 HHS: a walk-there route (APP.goThereWalk over a real pair) -> Print labels -> one .signpost-label per signpost of APP._walkThere.steps (no clash), decoded == data-guid == the step's guid, in route order
//   MUT qrValueSwap (served report_overlay.js) -> E1 · sheetName (served go_there.js) -> V1
// RUN: node viewer/tests/probe_qr_print.js   VERDICT: §P-QR-PRINT checks=<n> fail=<n> red=<k>/2 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'probe_qr_print.log'), out = [], TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pqrp-'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.sql': 'application/sql', '.svg': 'image/svg+xml', '.png': 'image/png', '.gif': 'image/gif' };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
const JAR = process.env.ZXING_JAR || path.join(os.homedir(), 'idempiere-dev-setup/idempiere/org.idempiere.p2.targetplatform/target/target-platform-repository/plugins/com.google.zxing.core_3.4.1.jar');
const SEED = path.join(ROOT, 'erp/ad_seed.db'), sq = q => { const o = cp.execFileSync('sqlite3', ['-readonly', '-separator', '\t', SEED, q], { encoding: 'utf8' }).trim(); return o ? o.split('\n').map(l => l.split('\t')) : []; };
let MUT = null, nImg = 0;
const MUTS = { qrValueSwap: ['/erp/report_overlay.js', 'var img = qrImg ? qrImg(sv) : null;', 'var img = qrImg ? qrImg(String(f.printName)) : null;'],
  sheetName: ['/viewer/go_there.js', "q.addData(l.guid);", "q.addData(l.name);"] };
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p === '/' ? '/viewer/viewer.html' : p), (e, buf) => { if (e) { res.writeHead(404); res.end(); return; }
  let body = buf; const M = MUT && MUTS[MUT];
  if (M && p === M[0]) { const t = buf.toString('utf8'); if (t.indexOf(M[1]) < 0) throw new Error('mutant ' + MUT + ' anchor not found'); body = Buffer.from(t.replace(M[1], M[2])); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }); });
function decode(urls) {
  if (!urls.length) return [];
  const files = urls.map(u => { const f = path.join(TMP, 'q' + (nImg++) + '.gif'); fs.writeFileSync(f, Buffer.from(String(u).split(',')[1] || '', 'base64')); return f; });
  const o = cp.execFileSync('java', ['-cp', JAR, path.join(ROOT, 'tests/tools/QrDecode.java')].concat(files), { encoding: 'utf8', maxBuffer: 1 << 26 }), by = {};
  o.trim().split('\n').forEach(l => { const t = l.split('\t'); by[t[0]] = /^ERR /.test(t[1]) ? t[1] : Buffer.from(t[1], 'base64').toString('utf8'); });
  return files.map(f => by[f]);
}

async function erp(br, base) {
  const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, serviceWorkers: 'block' }), pg = await ctx.newPage(), logs = [];
  pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.dismiss().catch(() => {}));
  const login = async () => { for (let i = 0; i < 80; i++) { await sleep(2500);
    const si = await pg.evaluate(() => { const vis = e => e && e.getBoundingClientRect().width > 0, s2 = document.getElementById('idmp-login-step2'), ok = document.getElementById('idmp-login-ok');
      if (s2 && s2.style.display !== 'none' && vis(ok)) { ok.click(); return 1; }
      const u = Array.from(document.querySelectorAll('.idmp-login-user')).filter(vis).find(r => /GardenAdmin/.test(r.textContent)); if (u) { u.click(); return 1; }
      return document.querySelectorAll('.idmp-adtab').length ? 2 : 0; }).catch(() => 0);
    if (si === 2) return true; } return false; };
  const tab = async n => { await pg.evaluate(n => { const t = Array.from(document.querySelectorAll('.idmp-adtab')).find(e => e.textContent.trim() === n); t && t.click(); }, n); await sleep(3000); };
  const rep = () => pg.evaluate(() => { const b = document.querySelector('#idmp-toolbar button[data-tb="report"]'); return b ? { exists: true, enabled: !b.disabled } : { exists: false, enabled: false }; });
  const press = async () => { const n = logs.length; await pg.evaluate(() => document.querySelector('#idmp-toolbar button[data-tb="report"]').click()); for (let i = 0; i < 40 && !logs.slice(n).some(l => /^§REPORT_TAB /.test(l)); i++) await sleep(250);
    const line = logs.slice(n).find(l => /^§REPORT_TAB /.test(l)) || null;
    const labels = await pg.evaluate(() => [...document.querySelectorAll('#reportPanel .rplabel')].map(b => ({ text: b.textContent, src: (b.querySelector('img[data-qr]') || {}).src || null, dq: (b.querySelector('img[data-qr]') || { getAttribute: () => null }).getAttribute('data-qr') })));
    return { line, labels }; };
  const R = {};
  await pg.goto(base + '/erp/idempiere.html?client=garden&window=139', { waitUntil: 'domcontentloaded', timeout: 300000 });
  R.login = await login(); if (!R.login) { await ctx.close(); return { err: 'login' }; }
  R.e3 = await rep();                                    // the Warehouse tab (M_Warehouse): no print format
  await tab('Locator'); R.e1btn = await rep(); R.e1 = R.e1btn.enabled ? await press() : null;
  await pg.goto(base + '/erp/idempiere.html?client=garden&window=232', { waitUntil: 'domcontentloaded', timeout: 300000 }); await login();
  R.e2btn = await rep(); R.e2 = R.e2btn.enabled ? await press() : null;
  R.errs = logs.filter(l => /^PAGEERR/.test(l)).slice(0, 3); await ctx.close(); return R;
}
function judgeE1(R) {
  if (!R || R.err || !R.e1) return { ok: false, why: R && (R.err || 'Report not enabled on Locator') };
  const L = R.e1.labels, dec = decode(L.map(l => l.src)), loc = {}; sq('SELECT m_locator_id, value FROM m_locator').forEach(r => { loc[r[0]] = r[1]; });
  const rows = +((/ rows=(\d+)/.exec(R.e1.line || '') || [])[1] || -1), bad = [];
  L.forEach((l, i) => { const id = dec[i]; if (!(id in loc)) bad.push('label ' + i + ' decoded ' + id + ' is no M_Locator_ID'); else if (l.text.indexOf(loc[id]) < 0) bad.push('label ' + i + ' QR ' + id + ' but prints "' + l.text.slice(0, 40) + '" (want Value ' + loc[id] + ')'); });
  return { ok: L.length > 0 && L.length === rows && !bad.length, n: L.length, rows, dec: dec.slice(0, 4), bad: bad.slice(0, 2), nbad: bad.length, line: R.e1.line };
}
function judgeE2(R) {
  if (!R || !R.e2) return { ok: false, why: 'Report not enabled on Request' };
  const L = R.e2.labels, dec = decode(L.map(l => l.src)), rq = {}; sq('SELECT r_request_uu, documentno FROM r_request').forEach(r => { rq[r[0]] = r[1]; });
  const bad = L.map((l, i) => (dec[i] in rq) && l.text.indexOf(rq[dec[i]]) >= 0 ? null : i + ':' + dec[i]).filter(Boolean);
  return { ok: L.length > 0 && !bad.length, n: L.length, dec, bad, line: R.e2.line };
}

async function viewer(br, base) {
  const ctx = await br.newContext({ viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), pg = await ctx.newPage(), logs = [];
  pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.dismiss().catch(() => {}));
  await pg.goto(base + '/viewer/viewer.html?db=../buildings/HHS_Office_Federated_extracted.db', { waitUntil: 'domcontentloaded', timeout: 300000 });
  let ready = false; for (let i = 0; i < 1200 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.APP && APP.db && APP.dbQuery && APP.streaming === false && APP.lazy)).catch(() => false); }
  if (!ready) { await ctx.close(); return { err: 'page not ready' }; }
  await sleep(2000);
  const R = {};
  R.route = await pg.evaluate(async () => {   // a real pair in a room with a route that crosses a room (the P-ANCHOR-PAGE P5 search; the pair is the probe's choice, not the truth)
    const A = APP; await A.lazy('gothere'); A.cacheStoreyLevels();
    const xs = A.dbQuery("SELECT m.guid, t.center_x, t.center_y, t.center_z FROM elements_meta m JOIN element_transforms t ON t.guid = m.guid WHERE m.ifc_class IN ('IfcFurnishingElement','IfcFurniture','IfcFlowTerminal','IfcSanitaryTerminal') AND m.storey IS NOT NULL ORDER BY m.guid LIMIT 400");
    let tried = 0, first = null;
    for (const x of xs) {
      const nb = A.dbQuery("SELECT t.guid FROM element_transforms t WHERE t.guid <> ? AND abs(t.center_x - ?) < 1.5 AND abs(t.center_y - ?) < 1.5 AND abs(t.center_z - ?) < 2 LIMIT 1", [x[0], x[1], x[2], x[3]]);
      if (!nb.length) continue; if (++tried > 60) break;
      const r = await A.goThereWalk([x[0], nb[0][0]]);
      if (r && r.ok) { const k = A._walkThere.steps.map(s => s.kind); if (k.indexOf('room') >= 0 && k.filter(z => z === 'door').length >= 2) return { tried, kinds: k }; if (!first) first = [x[0], nb[0][0]]; }
      A.closeGoThereRoute('probe-next');
    }
    if (first) { const r = await A.goThereWalk(first); return { tried, kinds: A._walkThere.steps.map(s => s.kind), noRoom: true }; }
    return { err: 'no walk-there route in ' + tried };
  });
  if (R.route.err) { await ctx.close(); return { err: R.route.err }; }
  const n = logs.length; R.btn = await pg.evaluate(() => { const b = document.getElementById('gothere-labels'); return !!(b && getComputedStyle(b).display !== 'none'); });
  try { await pg.tap('#gothere-labels', { timeout: 5000 }); R.tapped = true; } catch (e) { R.tapped = false; await pg.evaluate(() => document.getElementById('gothere-labels').click()); }
  for (let i = 0; i < 40 && !logs.slice(n).some(l => /^§SIGNPOST_SHEET /.test(l)); i++) await sleep(250);
  R.line = logs.slice(n).find(l => /^§SIGNPOST_SHEET /.test(l)) || null;
  R.want = await pg.evaluate(() => { const seen = {}; return APP._walkThere.steps.filter(s => s.kind !== 'clash' && !seen[s.guid] && (seen[s.guid] = 1)).map(s => ({ guid: String(s.guid), kind: s.kind })); });
  R.labels = await pg.evaluate(() => [...document.querySelectorAll('#signpost-sheet .signpost-label')].map(c => ({ guid: c.getAttribute('data-guid'), kind: c.getAttribute('data-kind'), name: c.firstChild.textContent, src: (c.querySelector('img') || {}).src || null })));
  R.errs = logs.filter(l => /^PAGEERR/.test(l)).slice(0, 3); await ctx.close(); return R;
}
function judgeV1(R) {
  if (!R || R.err) return { ok: false, why: R && R.err };
  const dec = decode(R.labels.map(l => l.src)), bad = [];
  R.labels.forEach((l, i) => { const w = R.want[i]; if (!w || l.guid !== w.guid || dec[i] !== w.guid) bad.push(i + ' ' + l.kind + ' "' + l.name + '" guid=' + l.guid + ' decoded=' + dec[i] + ' want=' + (w && w.guid)); });
  return { ok: R.btn && R.tapped && R.labels.length > 0 && R.labels.length === R.want.length && !bad.length, n: R.labels.length, want: R.want.length, names: R.labels.map(l => l.name), bad: bad.slice(0, 2), nbad: bad.length, kinds: R.route.kinds, noRoom: !!R.route.noRoom };
}

(async () => {
  let checks = 0, fail = 0, red = 0; const inc = [], ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  if (!fs.existsSync(JAR)) { S('INCONCLUSIVE no ZXing jar (set ZXING_JAR)'); S('§P-QR-PRINT checks=0 fail=0 red=0/2 verdict=INCONCLUSIVE'); fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0); }
  const srv = await new Promise(r => server.listen(0, '127.0.0.1', () => r(server))), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'] });
  try {
    const E = await erp(br, base); S('§P_QR_ERP ' + JSON.stringify({ err: E.err, e3: E.e3, e1btn: E.e1btn, e2btn: E.e2btn, e1line: E.e1 && E.e1.line, e2line: E.e2 && E.e2.line, errs: E.errs }));
    if (E.err) { inc.push('E1', 'E2', 'E3'); S('INCONCLUSIVE E1-E3 ' + E.err); }
    else {
      const e1 = judgeE1(E); ck('E1', e1.ok, 'Locator tab Report -> ' + e1.line + ' · labels=' + e1.n + ' == rows=' + e1.rows + ' · ZXing decoded ' + JSON.stringify(e1.dec) + ' · label/row mismatches=' + e1.nbad + ' ' + JSON.stringify(e1.bad) + (e1.why ? ' (' + e1.why + ')' : ''));
      const e2 = judgeE2(E); ck('E2', e2.ok, 'Request Report -> ' + e2.line + ' · decoded ' + JSON.stringify(e2.dec) + ' bad=' + JSON.stringify(e2.bad) + (e2.why ? ' (' + e2.why + ')' : ''));
      ck('E3', E.e3.exists && !E.e3.enabled, 'Warehouse tab (M_Warehouse, no print format): Report button exists=' + E.e3.exists + ' enabled=' + E.e3.enabled);
    }
    const V = await viewer(br, base), v1 = judgeV1(V); S('§P_QR_VIEWER ' + JSON.stringify({ err: V.err, line: V.line, btn: V.btn, tapped: V.tapped, errs: V.errs }));
    if (V.err) { inc.push('V1'); S('INCONCLUSIVE V1 ' + V.err); }
    else ck('V1', v1.ok, 'route ' + JSON.stringify(v1.kinds) + (v1.noRoom ? ' (no route with a room found)' : '') + ' · ' + V.line + ' · labels=' + v1.n + ' == signposts=' + v1.want + ' names ' + JSON.stringify(v1.names) + ' · ZXing mismatches=' + v1.nbad + ' ' + JSON.stringify(v1.bad));
    MUT = 'qrValueSwap'; const ME = await erp(br, base); MUT = null; const m1 = judgeE1(ME), c1 = !ME.err && !m1.ok; if (c1) red++; S('RED qrValueSwap E1 ' + (c1 ? 'caught' : 'NOT CAUGHT') + ' :: ' + JSON.stringify(m1.bad || m1.why));
    MUT = 'sheetName'; const MV = await viewer(br, base); MUT = null; const m2 = judgeV1(MV), c2 = !MV.err && !m2.ok; if (c2) red++; S('RED sheetName V1 ' + (c2 ? 'caught' : 'NOT CAUGHT') + ' :: ' + JSON.stringify(m2.bad || m2.why));
  } catch (e) { S('§WITNESS_ERR ' + String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); fail++; }
  await br.close(); srv.close(); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) { /* temp */ }
  S('§P-QR-PRINT checks=' + checks + ' fail=' + fail + ' red=' + red + '/2 verdict=' + (fail ? 'FAIL' : !checks || inc.length ? 'INCONCLUSIVE inconclusive=' + inc.join(',') : red < 2 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
