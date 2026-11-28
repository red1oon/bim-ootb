// ⚠ DO NOT REMOVE — WITNESS W-BOOT-FETCH (bim-compiler prompts/MOBILE_PERF.md "WO-37": the boot-weight tool tells the truth). READ THE LOG after every run; the exit code is not evidence.
// ISSUE THIS PROVES OR DISPROVES: scripts/boot_weight.js counted only the static <script src> tags of viewer/viewer.html, but a phone page also fetches code at boot that is NOT a tag (three.webgpu +
//   three.core, three.module, OrbitControls, three-mesh-bvh, Sky.js, sql-wasm.js, sql-wasm.wasm); every "phone boot MB" quoted before WO-37 was ~2.5 MB too low. The tool now derives `boot_fetch_bytes` from the
//   code (rule in its header). THIS witness proves the derivation equals what a real phone page requests — and can prove it WRONG (a literal the tool misses, a file it invents).
// RUN (Duplex, phone profile as witness_mobile_p1.js, service workers BLOCKED, cache DISABLED, headless, the launch options of witness_phone_axe.js):
//   the page is loaded to "ready" (APP.guidMap filled, streaming done, main pills present; polled every 100 ms) and every same-origin request that STARTED before the ready moment is recorded.
//   POPULATION RULE (stated, not tuned): same-origin requests whose path ends `.js` or `.wasm`, with these exclusions: cross-origin (the analytics script, CDN), `blob:` URLs (sql-wasm.js is fetched and run as a blob:
//   script; its own fetch is the counted request), and `viewer/locales/*.js` (language data parsed as text, its name is built at run time from the language: the tool lists it as `unresolved`, so the witness
//   requires exactly that: the locale file requested AND the tool's unresolved list naming `locales/`). Building data (.db, .bin, .sql), .json and images are not code.
//   B1  the set of population URLs EQUALS the tool's file set (static tags + non-tag boot fetches): both counts and the symmetric difference are printed; must be empty
//   B2  the byte sums are equal: bytes of the response bodies the page received vs the tool's boot_fetch_bytes (per-file bytes printed when they differ)
//   B3  RED CONTROL: the tool is run on a copy of its own derivation input with ONE non-tag literal removed (viewer/scene.js `import('./lib/Sky.js')`); the same B1 judge on the SAME recorded page must FAIL
//       (the tool then misses Sky.js). A red control that the judge passes is NOT-DETECTED and the verdict is INCONCLUSIVE.
// VERDICT: §W-BOOT-FETCH checks=2 fail=<n> red=<k>/1 verdict=PASS|FAIL|INCONCLUSIVE   (INCONCLUSIVE: not ready, an empty population, or the red control not detected)
// Run:  node viewer/tests/witness_boot_fetch.js   (env: PW=<playwright path> · BOOT_FETCH_LOG=<file>)
'use strict';
const { chromium } = require(process.env.PW || (require('os').homedir() + '/bim-ootb/tests/node_modules/playwright'));
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), LOG = process.env.BOOT_FETCH_LOG || path.join(__dirname, 'witness_boot_fetch.log');
const tool = require(path.join(ROOT, 'scripts', 'boot_weight.js'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.sql': 'text/plain', '.db': 'application/octet-stream', '.png': 'image/png', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const URL_PATH = '/viewer/viewer.html?db=buildings/Duplex_extracted.db';
const PHONE = { viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, serviceWorkers: 'block',
  userAgent: 'Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36' };
const LAUNCH = { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] };   // the options witness_boot_cpe_lazy.js uses: no GPU flags added, never headed
const out = []; const S = m => { out.push(m); console.log(m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve() {
  return new Promise(res => { const srv = http.createServer((req, rsp) => {
    const p = decodeURIComponent(req.url.split('?')[0]);
    fs.readFile(path.join(ROOT, p), (e, buf) => { if (e) { rsp.writeHead(404); rsp.end('404 ' + p); return; }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); rsp.end(buf); });
  }); srv.listen(0, '127.0.0.1', () => res({ srv, port: srv.address().port })); });
}

/** One phone page load; returns the same-origin code requests that started before ready, with the bytes each response carried. */
async function record(browser, port) {
  const ctx = await browser.newContext(PHONE), page = await ctx.newPage(), origin = 'http://127.0.0.1:' + port;
  const reqs = [];   // {path, t, resp}
  page.on('request', q => { const u = q.url(); if (u.startsWith(origin)) reqs.push({ q, path: new URL(u).pathname, t: Date.now() }); });
  const cdp = await ctx.newCDPSession(page); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.goto(origin + URL_PATH, { waitUntil: 'domcontentloaded' });
  let ready = null;
  for (let i = 0; i < 1500 && !ready; i++) { await sleep(100);
    const ok = await page.evaluate(() => !!(window.APP && window.APP.guidMap && Object.keys(window.APP.guidMap).length > 0 && window.APP.streaming === false && window._mainPillActions && window._mainPillActions.length > 0)).catch(() => false);
    if (ok) ready = Date.now(); }
  await sleep(3000);   // after-ready requests are recorded too, only to be printed as information
  const rows = [];
  for (const r of reqs) { const resp = await r.q.response().catch(() => null); let bytes = null;
    if (resp) bytes = await resp.body().then(b => b.length).catch(() => null);
    rows.push({ path: r.path, before: ready !== null && r.t <= ready, status: resp ? resp.status() : null, bytes }); }
  await ctx.close();
  return { ready: ready !== null, rows };
}

(async () => {
  const here = await serve(), browser = await chromium.launch(LAUNCH);
  S('§W-BOOT-FETCH run: Duplex, phone profile, service workers blocked, cache disabled');
  const rec = await record(browser, here.port);
  await browser.close(); here.srv.close();
  const isCode = p => /\.(js|wasm)$/.test(p);
  const isLocale = p => /^\/viewer\/locales\/[^/]+\.js$/.test(p);
  const before = rec.rows.filter(r => r.before && isCode(r.path)), after = rec.rows.filter(r => !r.before && isCode(r.path));
  const locale = before.filter(r => isLocale(r.path)), pop = before.filter(r => !isLocale(r.path) && r.status === 200);
  const real = new Map(); for (const r of pop) if (!real.has(r.path)) real.set(r.path, r.bytes);
  const dups = pop.length - real.size;
  S(`§W-BOOT-FETCH page ready=${rec.ready} requests=${rec.rows.length} code_before_ready=${before.length} (locale data excluded=${locale.length}: ${locale.map(r => r.path).join(',')}) population=${real.size} duplicate_requests=${dups} code_after_ready(info, not judged)=${after.map(r => r.path.replace(/^\//, '')).join(',') || 'none'}`);
  const judge = m => {   // the B1 + B2 judge over the recorded page and a tool result m
    const toolSet = new Map(); for (const t of m.tagRels) toolSet.set('/' + t, null);
    for (const [f, v] of m.bootFetch.files) toolSet.set('/' + f, v.bytes);
    const onlyReal = [...real.keys()].filter(k => !toolSet.has(k)), onlyTool = [...toolSet.keys()].filter(k => !real.has(k));
    let realBytes = 0; for (const b of real.values()) realBytes += b || 0;
    return { toolN: toolSet.size, realN: real.size, onlyReal, onlyTool, ok1: !onlyReal.length && !onlyTool.length, realBytes, toolBytes: m.bootFetchBytes, ok2: realBytes === m.bootFetchBytes };
  };
  const m = tool.measure(), j = judge(m);
  S(`§W-BOOT-FETCH tool: tags=${m.tags} non_tag_files=${m.bootFetch.files.size} (${[...m.bootFetch.files.keys()].join(', ')}) unresolved=${m.bootFetch.unresolved.length} phone_skipped=${m.bootFetch.phoneSkipped.join(',') || 'none'}`);
  const unresLocale = m.bootFetch.unresolved.some(u => /locales\//.test(u));
  const populated = real.size > 0 && m.tags > 0 && rec.ready;
  const res = [];
  const note = (id, state, why) => { res.push({ id, state }); S(`§W-BOOT-FETCH ${id} ${state} ${why}`); };
  const locOk = locale.length === 1 && unresLocale;
  note('B1', !populated ? 'INCONCLUSIVE' : (j.ok1 && locOk) ? 'PASS' : 'FAIL',
    `page requested ${j.realN} code files before ready, tool derives ${j.toolN}; page-only=[${j.onlyReal.join(', ')}] tool-only=[${j.onlyTool.join(', ')}]; locale data requested=${locale.length} and named by the tool's unresolved list=${unresLocale}`);
  note('B2', !populated ? 'INCONCLUSIVE' : j.ok2 ? 'PASS' : 'FAIL', `bytes the page received ${j.realBytes} vs tool boot_fetch_bytes ${j.toolBytes} (diff ${j.realBytes - j.toolBytes}); eager_bytes=${m.eager} non_tag_bytes=${m.nonTagBytes}`);
  // ---- B3 red control: ONE non-tag literal removed from the derivation input; the same judge, the same recorded page
  const RED_FROM = "import('./lib/Sky.js')";
  let mutated = 0;
  const m3 = tool.measure({ mutate: (f, tx) => { if (f === 'viewer/scene.js' && tx.includes(RED_FROM)) { mutated++; return tx.split(RED_FROM).join("Promise.resolve({})"); } return tx; } }), j3 = judge(m3);
  const det = mutated > 0 && !j3.ok1;
  S(`§W-BOOT-FETCH B3 ${det ? 'DETECTED' : 'NOT-DETECTED'} literal ${RED_FROM} removed from scene.js (${mutated} edit): the same B1 judge says ${j3.ok1 ? 'PASS' : 'FAIL'}; page-only=[${j3.onlyReal.join(', ')}] tool-only=[${j3.onlyTool.join(', ')}]; tool bytes ${j3.toolBytes} vs page ${j3.realBytes}`);
  const fail = res.filter(r => r.state === 'FAIL').length, inc = res.filter(r => r.state === 'INCONCLUSIVE').length + (det ? 0 : 1);
  const verdict = fail ? 'FAIL' : inc ? 'INCONCLUSIVE' : 'PASS';
  S(`§W-BOOT-FETCH checks=${res.length} fail=${fail} red=${det ? 1 : 0}/1 verdict=${verdict}`);
  fs.writeFileSync(LOG, out.join('\n') + '\n');
  process.exit(verdict === 'PASS' ? 0 : 1);
})().catch(e => { console.log('§W-BOOT-FETCH CRASH ' + (e && e.stack || e)); process.exit(2); });
