// ⚠ DO NOT REMOVE — PROBE P-VOSK-MEM (2026-12-07, prompts/NL_VOICE.md "Vosk memory cost"). READ nl/tests/probe_vosk_mem.log AFTER EVERY RUN.
// Inputs: VOSK_LIB (vosk-browser dist/vosk.js), VOSK_MODEL_TGZ (vosk-model-small-en-us-0.15.tar.gz). Headless Chromium, software GL, fake mic. Run: node nl/tests/probe_vosk_mem.js > nl/tests/probe_vosk_mem.log
// Measures the memory the Vosk recogniser costs in one tab: page heap, worker heap, and the browser's processes' RSS (OS truth, includes WASM).
const http = require('http'), fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const os = require('os'), LIB = process.env.VOSK_LIB, TGZ = process.env.VOSK_MODEL_TGZ, PAGE = path.join(__dirname, 'vosk_mem_page.html');
if (!LIB || !TGZ || !fs.existsSync(LIB) || !fs.existsSync(TGZ)) { console.log('§VOSK_MEM INCONCLUSIVE inputs missing: VOSK_LIB / VOSK_MODEL_TGZ'); process.exit(2); }
const srv = http.createServer((q, r) => { const f = q.url === '/vosk.js' ? LIB : q.url === '/m.tar.gz' ? TGZ : PAGE; r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.gz') ? 'application/gzip' : 'text/html' }); fs.createReadStream(f).pipe(r); });
function rssByDir(dir) { const per = []; let t = 0; for (const p of fs.readdirSync('/proc')) { if (!/^\d+$/.test(p)) continue; try { const c = fs.readFileSync(`/proc/${p}/cmdline`, 'utf8').replace(/\0/g, ' '); if (!c.includes(dir)) continue; const m = /VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p}/status`, 'utf8')); if (m) { t += +m[1]; per.push([p, +m[1], /--type=(\S+)/.exec(c)?.[1] || 'browser']); } } catch (e) {} } return { totalMB: t / 1024, per }; }
function rssDesc(dir) { const all = {}; for (const p of fs.readdirSync('/proc')) { if (!/^\d+$/.test(p)) continue; try { const st = fs.readFileSync(`/proc/${p}/stat`, 'utf8'); const pp = st.slice(st.lastIndexOf(')') + 2).split(' ')[1]; const c = fs.readFileSync(`/proc/${p}/cmdline`, 'utf8').replace(/\0/g, ' '); const m = /VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p}/status`, 'utf8')); all[p] = { pp, c, kb: m ? +m[1] : 0 }; } catch (e) {} }
  const roots = Object.keys(all).filter(p => all[p].c.includes(dir) && !/--type=/.test(all[p].c)); const set = new Set(roots); let grew = true; while (grew) { grew = false; for (const p in all) if (!set.has(p) && set.has(all[p].pp)) { set.add(p); grew = true; } }
  const per = [...set].map(p => [p, all[p].kb, /--type=(\S+)/.exec(all[p].c)?.[1] || 'browser']); return { totalMB: per.reduce((a, x) => a + x[1], 0) / 1024, per }; }
function rssTree(root) { // sum VmRSS (kB) of root + all descendants
  let pids = [String(root)], i = 0; while (i < pids.length) { try { const k = fs.readFileSync(`/proc/${pids[i]}/task/${pids[i]}/children`, 'utf8').trim(); if (k) pids.push(...k.split(/\s+/)); } catch (e) {} i++; }
  let t = 0, per = []; for (const p of pids) { try { const m = /VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p}/status`, 'utf8')); const c = fs.readFileSync(`/proc/${p}/cmdline`, 'utf8').replace(/\0/g, ' '); if (m) { t += +m[1]; per.push([p, +m[1], /--type=(\S+)/.exec(c)?.[1] || 'browser']); } } catch (e) {} } return { totalMB: t / 1024, per };
}
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const UDD = fs.mkdtempSync(path.join(os.tmpdir(), 'vosk-mem-udd-')); const ctx = await chromium.launchPersistentContext(UDD, { headless: true, args: ['--use-gl=swiftshader', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }); const b = { close: () => ctx.close() };
  await ctx.grantPermissions(['microphone']); const p = ctx.pages()[0] || await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
  await cdp.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: false, flatten: true }); const wsess = []; cdp.on('Target.attachedToTarget', e => { if (e.targetInfo.type === 'worker') wsess.push(e.sessionId); });
  const workers = []; p.on('worker', w => workers.push(w));
  await p.goto(`http://127.0.0.1:${port}/`);
  async function snap(tag) {
    await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await new Promise(r => setTimeout(r, 1500));
    const h = await cdp.send('Runtime.getHeapUsage'); let wh = [];
    for (const w of workers) { try { const cs = await p.context().newCDPSession(w).catch(() => null); if (cs) { const u = await cs.send('Runtime.getHeapUsage'); wh.push(u.usedSize); } else wh.push('n/a'); } catch (e) { wh.push('err'); } }
    const rs = rssDesc(UDD);
    const rend = rs.per.filter(x => x[2] === 'renderer').reduce((a, x) => a + x[1], 0) / 1024; const types = rs.per.map(x => x[2] + ':' + Math.round(x[1] / 1024)).join(',');
    console.log(`§VOSK_MEM ${tag} page_heap_used_mb=${(h.usedSize / 1048576).toFixed(1)} workers=${workers.length} worker_heap_mb=${JSON.stringify(wh.map(v => typeof v === 'number' ? +(v / 1048576).toFixed(1) : v))} renderer_rss_mb=${rend.toFixed(1)} all_chrome_rss_mb=${rs.totalMB.toFixed(1)} procs=${types}`);
  }
  await snap('baseline');
  console.log('§VOSK_STEP ' + await p.evaluate(() => step('lib'))); await snap('lib_loaded');
  console.log('§VOSK_STEP ' + await p.evaluate(() => step('model'))); await snap('model_loaded');
  console.log('§VOSK_STEP ' + await p.evaluate(() => step('listen'))); await new Promise(r => setTimeout(r, 8000)); await snap('listening_8s');
  await new Promise(r => setTimeout(r, 20000)); await snap('listening_28s');
  console.log(`§VOSK_FILES lib_bytes=${fs.statSync(LIB).size} model_tgz_bytes=${fs.statSync(TGZ).size}`);
  await b.close(); srv.close(); fs.rmSync(UDD, { recursive: true, force: true });
})().catch(e => { console.log('§VOSK_MEM_ERR ' + (e && e.stack || e)); process.exit(1); });
