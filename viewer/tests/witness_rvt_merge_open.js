// ⚠ DO NOT REMOVE — W-RVT-MERGE-OPEN. SCOPE: bim-ootb prompts/LargeRVT.md §4i (the film's chapter 1). Read the § log after every run; the exit code is not evidence.
// ISSUE IT EXPOSES: several .rvt of one project, picked one after another in the Viewer's own Open… chooser, end as ONE merged scene: do they
// (M1) open, (M2) merge with the counts adding up, (M3) land in one frame, (M4) fit one tab, and (M5) what .rvt-only data the merged model holds.
// Data level only (log lines, counts, seconds, megabytes). Private inputs by env path; counts only on stdout; the full log goes to RVT_LOG (outside the repo).
// Run: RVT_FILES='/a.rvt|/b.rvt|/c.rvt' [VAULT_BIN= RVTIO_NONET=] node viewer/tests/witness_rvt_merge_open.js      (the instrument must own 127.0.0.1:47800: the Viewer's fixed port)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = path.join(__dirname, '..', '..'), FILES = (process.env.RVT_FILES || '').split('|').filter(f => f && fs.existsSync(f));
const VAULT = process.env.VAULT_BIN || path.join(os.homedir(), '.cache/rvt_bridge/vault-target/release/rvt-vault'), NONET = process.env.RVTIO_NONET || path.join(os.homedir(), 'bim-compiler/scripts/rvt_bridge/rvtio_nonet.sh');
const LOG = process.env.RVT_LOG || path.join(os.homedir(), '.cache/rvt_bridge/runs/witness_rvt_merge_open.full.log');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.db': 'application/octet-stream' };
const TAG = '§W_RVT_MERGE', say = s => console.log(s), sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, inconclusive = 0;
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
function rendererRss(rootPid) { let best = 0;
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue;
    try { const cmd = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (!cmd.includes('--type=renderer')) continue; let p = +d, ok = false;
      for (let i = 0; i < 6 && p > 1; i++) { p = +(/PPid:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p}/status`, 'utf8')) || [])[1]; if (p === rootPid) { ok = true; break; } }
      if (ok) best = Math.max(best, +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${d}/status`, 'utf8')) || [0, 0])[1]); } catch (e) { /* gone */ } }
  return Math.round(best / 1024); }
(async () => {
  if (FILES.length < 2) { say(`${TAG}_VERDICT INCONCLUSIVE reason=fewer than two readable files in RVT_FILES (${FILES.length})`); process.exitCode = 2; return; }
  const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const PORT = server.address().port;
  let vault = null; if (fs.existsSync(VAULT) && fs.existsSync(NONET)) { const lg = fs.openSync(LOG + '.vault', 'w'); vault = cp.spawn(VAULT, ['--rvtio-nonet', NONET, '--allow-origin', `http://127.0.0.1:${PORT}`], { stdio: ['ignore', lg, lg] }); await sleep(1500); }
  const tag = '--rvt-witness-tag=' + process.pid;
  const browser = await chromium.launch({ headless: true, args: ['--disable-gpu', '--use-angle=swiftshader', '--js-flags=--max-old-space-size=' + (process.env.HB_HEAP_MB || 8192), tag] });
  let pid = 0; for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const c = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (c.includes(tag) && !c.includes('--type=')) { pid = +d; break; } } catch (e) { } }
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { delete window.showOpenFilePicker; } catch (e) { } });
  await ctx.addInitScript(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, require('../../common/rvt_affirm.js').TEXT_HASH);
  const page = await ctx.newPage(), lines = []; let peak = 0, next = null, dead = false;
  const full = fs.openSync(LOG, 'w'), timer = setInterval(() => { peak = Math.max(peak, rendererRss(pid)); }, 500);
  page.on('console', m => { const t = m.text(); if (t.includes('§')) { lines.push(t); fs.writeSync(full, t.slice(0, 1500) + '\n'); } });
  page.on('crash', () => { dead = true; }); page.on('filechooser', fc => fc.setFiles(next).catch(e => lines.push('§W_SETFILES_FAIL ' + String(e.message).slice(0, 200))));
  const census = () => page.evaluate(() => { const q = s => { try { return (window.APP.db.exec(s)[0] || { values: [] }).values; } catch (e) { return null; } };
    const cols = (q('PRAGMA table_info(elements_meta)') || []).map(r => r[1]), b = cols.indexOf('building') >= 0;
    const per = q('SELECT ' + (b ? 'm.building' : "'(one)'") + ', COUNT(*), MIN(t.center_x), MAX(t.center_x), MIN(t.center_y), MAX(t.center_y), MIN(t.center_z), MAX(t.center_z) FROM elements_meta m LEFT JOIN element_transforms t ON t.guid=m.guid GROUP BY 1 ORDER BY 2 DESC') || [];
    return { n: (q('SELECT COUNT(*) FROM elements_meta') || [[0]])[0][0], per: per.map(r => ({ n: r[1], box: r.slice(2) })), heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null }; });
  const ready = () => page.waitForFunction(() => { try { return window.APP && APP.db && APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] > 0 && typeof APP.openModelDb === 'function'; } catch (e) { return false; } }, null, { timeout: 2400e3, polling: 1000 });
  const steps = [];
  try {
    await page.goto(`http://127.0.0.1:${PORT}/viewer/viewer.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.APP && typeof window.APP.openModelDb === 'function', null, { timeout: 180e3 });
    for (let k = 0; k < FILES.length && !dead; k++) {
      const mb = Math.round(fs.statSync(FILES[k]).size / 1048576), before = k ? await census() : { n: 0 }, L0 = lines.length, t0 = Date.now(); next = FILES[k];
      // the page's own reach to the instrument just before the pick (LargeRVT §4i: a running instrument was once taken for absent on the third file)
      const hello = await page.evaluate(async () => { const t = performance.now(); try { const ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000); const r = await fetch('http://127.0.0.1:47800/v1/hello', { signal: ac.signal, cache: 'no-store' }); clearTimeout(to); return { ok: r.ok, status: r.status, ms: Math.round(performance.now() - t) }; } catch (e) { return { ok: false, err: String(e && e.message || e).slice(0, 120), ms: Math.round(performance.now() - t) }; } });
      say(`${TAG} file=${k + 1} instrument_reach_from_page ${JSON.stringify(hello)}`);
      await page.evaluate(() => { window.APP.openModelDb(); });
      let merged = null;
      if (k === 0) {   // the Viewer starts on its default model, so the first open asks too: "open as a new model" (the film starts from the Blank card, where it does not ask)
        const first = await Promise.race([page.waitForSelector('#merge-modal #merge-new-btn', { state: 'visible', timeout: 2400e3 }).then(() => 'asked'), page.waitForFunction(() => /[?&]db=/.test(location.search), null, { timeout: 2400e3, polling: 1000 }).then(() => 'navigated')]);
        if (first === 'asked') { await page.click('#merge-new-btn'); await page.waitForFunction(() => /[?&]db=/.test(location.search), null, { timeout: 600e3, polling: 1000 }); }
        say(`${TAG} first_open=${first}`); await ready(); }
      else {
        await page.waitForSelector('#merge-modal #merge-btn', { state: 'visible', timeout: 2400e3 });
        await page.click('#merge-btn');
        for (let i = 0; i < 2400 && !merged && !dead; i++) { await sleep(1000); merged = lines.slice(L0).find(l => /§MERGE_DONE file=|§MERGE_FAIL/.test(l)); }
        await sleep(3000);
      }
      const secs = (Date.now() - t0) / 1000, c = dead ? { n: 0, per: [], heap: null } : await census(), seg = lines.slice(L0);
      const conv = seg.find(l => /§RVT_OPEN_CONVERT/.test(l)) || '', prog = seg.filter(l => /§RVT_PROGRESS/.test(l)).length, geo = (seg.find(l => /§MERGE_GEOREF/.test(l)) || '').replace(/pin=\([^)]*\)/, 'pin=(…)').slice(0, 140);
      const viaSecs = (/via=(\w+) secs=([\d.]+)/.exec(conv) || []).slice(1).join(' ');
      if (!dead) { const dt = await page.evaluate(() => { const o = {}, q = s => { try { return (window.APP.db.exec(s)[0] || { values: [] }).values; } catch (e) { return null; } };
          ['ifc_spaces', 'rooms_meta', 'spatial_structure', 'element_pset_native', 'element_pset_common', 'element_psets', 'element_source_id', 'element_type', 'element_world_bbox'].forEach(t => { const r = q('SELECT COUNT(*) FROM "' + t + '"'); o[t] = r ? r[0][0] : 'no table'; });
          const ps = q('SELECT pset, COUNT(*) FROM element_psets GROUP BY 1 ORDER BY 2 DESC LIMIT 6') || q('SELECT pset_name, COUNT(*) FROM element_psets GROUP BY 1 ORDER BY 2 DESC LIMIT 6') || [];
          return { o, ps: ps.map(r => String(r[0]).slice(0, 28) + ':' + r[1]) }; });
        say(`${TAG} file=${k + 1} data_tables ${JSON.stringify(dt.o)} element_psets_by_set=${JSON.stringify(dt.ps)}`); }
      steps.push({ k, mb, secs, before: before.n, after: c.n, per: c.per, rss: peak, conv: !!conv, prog, merged, geo });
      say(`${TAG} file=${k + 1}/${FILES.length} mb=${mb} secs=${secs.toFixed(1)} convert=${viaSecs || 'NONE'} progress_lines=${prog} elements ${before.n}->${c.n} models_in_scene=${c.per.length} heap_mb=${c.heap} peak_rss_mb=${peak}${k ? ' | ' + String(merged || 'NO §MERGE_DONE').replace(/file=\S+/, 'file=…').slice(0, 150) + ' | ' + geo : ''}`);
    }
    const okOpen = steps.every(s => s.conv && s.prog > 0 && s.after > s.before);
    check('M1 OPENED', 'every picked .rvt was converted (its line and a progress line logged) and added elements', dead ? false : okOpen, steps.map(s => `#${s.k + 1}:+${s.after - s.before}`).join(' '));
    const mg = steps.slice(1);
    check('M2 MERGED', 'each later file went through the merge dialog and the scene holds one model more each time', !dead && mg.every(s => s.merged && /§MERGE_DONE/.test(s.merged) && s.per.length >= s.k + 1), mg.map(s => `#${s.k + 1}: done=${!!(s.merged && /DONE/.test(s.merged))} models=${s.per.length}`).join(' '));
    const last = steps[steps.length - 1], boxes = (last ? last.per : []).map(p => p.box);
    const share = (a, b) => { if (!a || !b || a[0] == null || b[0] == null) return null; const ox = Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0])), oy = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[2], b[2])), sa = (a[1] - a[0]) * (a[3] - a[2]), sb = (b[1] - b[0]) * (b[3] - b[2]); return Math.min(sa, sb) > 0 ? ox * oy / Math.min(sa, sb) : null; };
    const sh = boxes.slice(1).map(b => share(boxes[0], b));
    say(`${TAG} frames models=${boxes.length} plan_size_m=${boxes.map(b => b[0] == null ? '?' : `${(b[1] - b[0]).toFixed(0)}x${(b[3] - b[2]).toFixed(0)}`).join(' | ')} z_range_m=${boxes.map(b => b[4] == null ? '?' : `${b[4].toFixed(0)}..${b[5].toFixed(0)}`).join(' | ')} overlap_share_with_largest=${sh.map(x => x == null ? '?' : x.toFixed(2)).join(' ')}`);
    check('M3 ONE FRAME', 'the models overlap in plan (share of the smaller box, each against the largest model)', boxes.length < 2 || sh.some(x => x == null) ? null : sh.every(x => x >= 0.5), `shares=${sh.map(x => x == null ? '?' : x.toFixed(2)).join(' ')}`);
    check('M4 FITS', 'one tab held every file (no crash); peak renderer memory printed', !dead, `peak_rss_mb=${peak} per_file=${steps.map(s => s.rss).join(',')} died_at_file=${dead ? steps.length : '-'}`);
    if (!dead) { const m5 = await page.evaluate(() => { const q = s => { try { return (window.APP.db.exec(s)[0] || { values: [[null]] }).values[0][0]; } catch (e) { return null; } };
        return { rooms: q('SELECT COUNT(*) FROM ifc_spaces'), rooms_named: q("SELECT COUNT(*) FROM ifc_spaces WHERE COALESCE(long_name,'')<>''"), rvt_psets: q("SELECT COUNT(DISTINCT guid) FROM element_pset_native WHERE pset LIKE 'Rvt%'"), families: q("SELECT COUNT(DISTINCT value) FROM element_pset_native WHERE pset='Other' AND name='Family'"),
          types: q("SELECT COUNT(DISTINCT value) FROM element_pset_native WHERE pset='Other' AND name='Type'"), element_ids: q('SELECT COUNT(*) FROM element_source_id'), levels: q("SELECT COUNT(DISTINCT value) FROM element_pset_native WHERE name='Level'"),
          marks: q("SELECT COUNT(*) FROM element_pset_native WHERE name='Mark' AND COALESCE(value,'')<>''"), comments: q("SELECT COUNT(*) FROM element_pset_native WHERE name='Comments' AND COALESCE(value,'')<>''") }; });
      const tabs = await page.evaluate(() => { const o = {}; try { (window.APP.db.exec("SELECT name FROM sqlite_master WHERE type='table'")[0] || { values: [] }).values.forEach(r => { try { o[r[0]] = window.APP.db.exec('SELECT COUNT(*) FROM "' + r[0] + '"')[0].values[0][0]; } catch (e) { o[r[0]] = '?'; } }); } catch (e) { } return o; });
      say(`${TAG} M5 tables_in_the_merged_model ${JSON.stringify(tabs)}`);
      say(`${TAG} M5 rvt_only_data ${JSON.stringify(m5)}`);
      check('M5 RVT-ONLY DATA', 'the merged model holds data the reader keeps beyond plain IFC geometry (rooms, Revit property sets, families, ElementIds)', (m5.rooms || 0) + (m5.rvt_psets || 0) + (m5.families || 0) > 0 ? true : null, JSON.stringify(m5)); }
    say(`${TAG}_VERDICT ${fail ? 'FAIL' : inconclusive ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'} fail=${fail} inconclusive=${inconclusive} files=${FILES.length} headless=software_GL`);
  } catch (e) { say(`${TAG} ERROR ${String(e && e.message || e).slice(0, 300)} dead=${dead} peak_rss_mb=${peak}`); lines.slice(-6).forEach(l => say('  last: ' + l.replace(/name=\S+|file=\S+/g, '…').slice(0, 200))); say(`${TAG}_VERDICT ${dead ? 'FAIL' : 'INCONCLUSIVE'} fail=${fail} inconclusive=${inconclusive + 1} reason=${dead ? 'tab_died' : 'harness_error'}`); process.exitCode = 2; }
  finally { clearInterval(timer); try { vault && vault.kill(); } catch (e) { } try { await browser.close(); } catch (e) { } server.close(); if (fail) process.exitCode = 1; }
})();
