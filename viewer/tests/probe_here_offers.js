// ⚠ DO NOT REMOVE — PROBE P-HERE-OFFERS (prompts/NLP_GUIDED_CATEGORIES.md "Item 4b"). READ viewer/tests/probe_here_offers.log after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: W-HERE-OFFERS judges the offers over a stub. This judges the REAL warehouse page on a PHONE profile: a bin label read with NO walk open goes through the ONE entry to
//   WHAT'S HERE, the page offers the bin's contents (its own store, ProjOrderState.shared), "yes" walks contents -> its order -> "<order>. Is that the one?" -> "yes" shows the record card, and the phone's memory
//   stays inside the PHONE MEMORY GUARD (no HQ-only erp/ module, heap delta <= 40 MB over ready).
// SIMULATED (said): the page's voice (its own final() through the test seam window.__findTalkTest, as P-WHATS-HERE); the label read = APP.anchorInput('101', 'qr') (the camera is judged by P-ANCHOR-PAGE).
//   Headless Chromium on a phone profile, SOFTWARE GL only (swiftshader), service worker blocked, never headed, never the GPU. No glasses are connected (the glasses push is judged by W-HERE-OFFERS O5).
//   B1 §ANCHOR_IN via=qr to=here · §HERE_ANCHOR known=1 · §HERE_OFFER bin=101 offers=1 · said "You are at <bin>. Do you want to see what is in this bin?" · pending "here offer"
//   B2 "yes" -> said "<n> products here. <first>, <qty>. Do you want to see its order?" with n / first / qty == the page's OWN store (M_StorageOnHand at 101, read here through ProjOrderState.shared)
//   B3 "yes" -> "<PrintName> <DocumentNo>, … Is that the one?" -> "yes" -> §HERE_DOC shown=<that label> and the #here-doc card shows it
//   M-PHONE §PHONE_MEM at ready / talk / whats-here / record: erpModules == 0 at every step, the delta over ready <= 40 MB (the coordinator's budget, PHONE MEMORY GUARD)
//   MUT noDoc (served find_talk.js: the facade never calls hereDoc) -> B3 FAILS
// RUN: node viewer/tests/probe_here_offers.js   VERDICT: §P-HERE-OFFERS checks=<n> fail=<n> red=<k>/1 verdict=PASS|FAIL|INCONCLUSIVE
'use strict';
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), LOG = path.join(__dirname, 'probe_here_offers.log'), out = [];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.db': 'application/octet-stream', '.png': 'image/png', '.sql': 'application/sql' };
const S = m => { out.push(m); console.log(m); }, sleep = ms => new Promise(r => setTimeout(r, ms));
let MUT = null;
const MUTS = { noDoc: ['/viewer/find_talk.js', 'if (orr.doc && o.hereDoc) o.hereDoc(orr.doc);', ''] };
const server = http.createServer((req, res) => { const p = decodeURIComponent(req.url.split('?')[0]); fs.readFile(path.join(ROOT, p === '/' ? '/viewer/viewer.html' : p), (e, buf) => { if (e) { res.writeHead(404); res.end(); return; }
  let body = buf; const M = MUT && MUTS[MUT]; if (M && p === M[0]) { const t = buf.toString('utf8'); if (t.indexOf(M[1]) < 0) throw new Error('mutant ' + MUT + ' anchor not found'); body = Buffer.from(t.replace(M[1], M[2])); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(body); }); });
const HQONLY = new Set(Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'viewer/modules.json'), 'utf8')).modules).filter(([k, v]) => /^erp\//.test(k) && v.phone === false).map(([k]) => k));
const isHq = u => { const m = /\/(erp\/[^?#]+)/.exec(u); return !!m && HQONLY.has(m[1]); };
const PHONE = { viewport: { width: 412, height: 860 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36' };
const INIT = () => {
  window.__said = []; window.__stub = { cb: null };
  const say = t => { window.__said.push(t); return Promise.resolve(); }; say.cancel = () => {};
  window.__findTalkTest = { walkWait: 600000, say, engine: { name: 'stub', prepare: async () => true, start: async o => { window.__stub.cb = o; }, stop() {}, setPhrases: async () => {}, level: () => 0.5 } };
};
async function run(br, base) {
  const ctx = await br.newContext(PHONE); await ctx.addInitScript(INIT);
  const pg = await ctx.newPage(), logs = [], reqs = []; pg.on('request', r => reqs.push(r.url())); pg.on('console', m => logs.push(m.text())); pg.on('pageerror', e => logs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.dismiss().catch(() => {}));
  const R = { mem: [] }; let cdp = null;
  const mem = async step => { if (!cdp) cdp = await pg.context().newCDPSession(pg); for (let i = 0; i < 2; i++) { await cdp.send('HeapProfiler.collectGarbage'); await sleep(150); }
    const mb = await pg.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : -1); if (step === 'ready') R.base = mb; const d = mb - R.base, hq = reqs.filter(isHq).length, all = reqs.filter(u => /\/erp\//.test(u)).length;
    R.mem.push({ step, mb, d, hq, all }); S('§PHONE_MEM step=' + step + ' heapMB=' + mb.toFixed(1) + ' deltaMB=' + d.toFixed(1) + ' erpModules=' + hq + ' erpAll=' + all); };
  await pg.goto(base + '/viewer/viewer.html?db=../buildings/warehouse_gardenworld.db', { waitUntil: 'domcontentloaded', timeout: 180000 });
  let ready = false; for (let i = 0; i < 400 && !ready; i++) { await sleep(300); ready = await pg.evaluate(() => !!(window.APP && APP.db && APP.dbQuery && APP._SQL && window.ProjOrderState && APP.lazy)).catch(() => false); }
  if (!ready) { R.err = 'viewer not ready'; await ctx.close(); return R; }
  await mem('ready');
  await pg.evaluate(() => APP.openFindPanel('')); for (let i = 0; i < 150 && !(await pg.evaluate(() => !!document.getElementById('find-mode-ask'))); i++) await sleep(200);
  await pg.evaluate(() => document.getElementById('find-mode-ask').click()); for (let i = 0; i < 150 && !logs.some(l => /§FIND_TALK ready/.test(l)); i++) await sleep(200);
  // a PHONE starts Talk by itself (§TALK_DEFAULT phone-default); a tap while that start runs turns it OFF (found by this probe's first runs) — so wait for it, and tap only if it never listens
  const phase = () => pg.evaluate(() => { const v = window.__findTalk && window.__findTalk.voice && window.__findTalk.voice(); const s = v && v.state ? v.state() : null; return s && s.phase; });
  for (let i = 0; i < 100 && (await phase()) !== 'listening'; i++) await sleep(150);
  if ((await phase()) !== 'listening') { await pg.evaluate(() => document.getElementById('find-talk-pill').click()); for (let i = 0; i < 100 && (await phase()) !== 'listening'; i++) await sleep(150); }
  if ((await phase()) !== 'listening') { R.err = 'Talk not listening'; await ctx.close(); return R; }
  await mem('talk');
  await pg.evaluate(() => APP.lazy('anchor'));
  const pending = () => pg.evaluate(() => { const v = window.__findTalk && window.__findTalk.voice && window.__findTalk.voice(); return v && v.state ? v.state().pending : null; });
  R.v0 = await pg.evaluate(() => { const v = window.__findTalk && window.__findTalk.voice && window.__findTalk.voice(); const s = v && v.state ? v.state() : null; let sp = null; try { sp = localStorage.getItem('bim_nl_speaker_v1'); } catch (e) { /* none */ } return { phase: s && s.phase, reason: s && s.reason, speaker: sp }; });
  R.v0.log = logs.filter(l => /§NL_VOICE|§TALK_|§FIND_TALK (voice|pill)/.test(l)).slice(-14);
  // B1: the bin label, no walk open
  let n = logs.length; await pg.evaluate(() => { window.__said.length = 0; }); await pg.evaluate(() => APP.anchorInput('101', 'qr'));
  for (let i = 0; i < 200 && !logs.slice(n).some(l => /^§WHATS_HERE (clashes|none)/.test(l)); i++) await sleep(250); await sleep(800);
  R.b1 = { inLine: logs.slice(n).find(l => /^§ANCHOR_IN /.test(l)) || null, here: logs.slice(n).find(l => /^§HERE_ANCHOR /.test(l)) || null, bin: logs.slice(n).find(l => /^§HERE_OFFER bin=/.test(l)) || null,
    whats: logs.slice(n).find(l => /^§WHATS_HERE (clashes|none)/.test(l)) || null, said: await pg.evaluate(() => window.__said.slice()), pending: await pending(), talk: logs.slice(n).filter(l => /§WHATS_HERE_SAY|§NL_VOICE|§FIND_TALK here|§HERE_OFFER|§TALK_/.test(l)).slice(0, 12) };
  await mem('whats-here');
  // the truth, from the page's OWN store (ProjOrderState.shared: the same instance whats_here.js read)
  R.truth = await pg.evaluate(async () => { const st = await window.ProjOrderState.shared(APP._SQL, () => APP.cachedFetch('../erp/ad_seed.db'), 'probe');
    const r = st.db.exec('SELECT p.name, SUM(s.qtyonhand) FROM m_storageonhand s JOIN m_product p ON p.m_product_id = s.m_product_id WHERE s.m_locator_id = 101 GROUP BY s.m_product_id HAVING SUM(s.qtyonhand) <> 0 ORDER BY SUM(s.qtyonhand) DESC, p.name');
    const v = r.length ? r[0].values : []; return { n: v.length, first: v[0] && v[0][0], qty: v[0] && v[0][1] }; });
  const yes = async () => { const k = await pg.evaluate(() => window.__said.length); await Promise.race([pg.evaluate(() => window.__stub.cb.final('yes')), sleep(20000)]); for (let i = 0; i < 40 && (await pg.evaluate(() => window.__said.length)) === k; i++) await sleep(150); await sleep(400); return pg.evaluate(k2 => window.__said.slice(k2), k); };
  R.b2 = { said: await yes(), pending: await pending() };
  R.b3a = { said: await yes(), pending: await pending() };
  n = logs.length; R.b3 = { said: await yes(), doc: null };
  R.b3.doc = logs.slice(n).find(l => /^§HERE_DOC /.test(l)) || null; R.b3.card = await pg.evaluate(() => { const c = document.getElementById('here-doc'); return c && c.style.display !== 'none' ? c.querySelector('.here-doc-t').textContent : null; });
  await mem('record');
  R.errs = logs.filter(l => /^PAGEERR/.test(l)).slice(0, 3); await ctx.close(); return R;
}
const b3 = R => { const ask = (R.b3a && R.b3a.said || []).join(' '), m = /^(.+?), .*Is that the one\?$/.exec(ask), label = m && m[1];
  return !!(label && R.b3a.pending === 'here offer' && R.b3.doc === '§HERE_DOC shown=' + JSON.stringify(label) && R.b3.card === label) ? label : null; };
(async () => {
  let checks = 0, fail = 0, red = 0; const ck = (id, ok, m) => { checks++; if (!ok) fail++; S((ok ? 'PASS ' : 'FAIL ') + id + ' ' + m); };
  const srv = await new Promise(r => server.listen(0, '127.0.0.1', () => r(server))), base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch({ args: ['--enable-precise-memory-info', '--no-sandbox', '--disable-gpu', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing'] });
  let inc = false;
  try {
    const R = await run(br, base); S('§P_HERE_OFFERS ' + JSON.stringify(R).slice(0, 2500));
    if (R.err) { inc = true; S('INCONCLUSIVE ' + R.err); }
    else {
      const s1 = R.b1.said[R.b1.said.length - 1] || '', T = R.truth, s2 = (R.b2.said || []).join(' ');
      ck('B1', /via=qr to=here/.test(R.b1.inLine || '') && /known=1/.test(R.b1.here || '') && /^§HERE_OFFER bin=101 offers=1/.test(R.b1.bin || '') && /^You are at .+\. Do you want to see what is in this bin\?$/.test(s1) && R.b1.pending === 'here offer',
        R.b1.inLine + ' · ' + R.b1.here + ' · ' + R.b1.bin + ' · said ' + JSON.stringify(s1) + ' · pending=' + R.b1.pending);
      ck('B2', T.n > 0 && s2 === T.n + ' products here. ' + T.first + ', ' + T.qty + '. Do you want to see its order?' && R.b2.pending === 'here offer', 'said ' + JSON.stringify(s2) + ' · the page store at 101: ' + JSON.stringify(T) + ' · pending=' + R.b2.pending);
      const lb = b3(R); ck('B3', !!lb, 'asked ' + JSON.stringify(R.b3a.said) + ' · ' + R.b3.doc + ' · card ' + JSON.stringify(R.b3.card) + ' · then said ' + JSON.stringify(R.b3.said));
      const mx = Math.max.apply(null, R.mem.map(m => m.d)); ck('M-PHONE', R.mem.length === 4 && R.mem.every(m => m.hq === 0) && mx <= 40, 'steps ' + JSON.stringify(R.mem.map(m => m.step + ':' + m.d.toFixed(1) + 'MB/erp' + m.hq)) + ' · max delta ' + mx.toFixed(1) + ' MB (limit 40) · ready heap ' + R.base.toFixed(1) + ' MB');
    }
    MUT = 'noDoc'; const M = await run(br, base); MUT = null; const c = !M.err && !b3(M); if (c) red++; S('RED noDoc B3 ' + (c ? 'caught' : 'NOT CAUGHT') + ' :: ' + (M.err || JSON.stringify(M.b3)));
  } catch (e) { S('§WITNESS_ERR ' + String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); fail++; }
  await br.close(); srv.close();
  S('§P-HERE-OFFERS checks=' + checks + ' fail=' + fail + ' red=' + red + '/1 verdict=' + (fail ? 'FAIL' : !checks || inc ? 'INCONCLUSIVE' : red < 1 ? 'FAIL' : 'PASS'));
  fs.writeFileSync(LOG, out.join('\n') + '\n'); process.exit(0);
})();
