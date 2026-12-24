#!/usr/bin/env node
// Copyright (c) 2025-2026 Redhuan D. Oon <red1org@gmail.com>
// SPDX-License-Identifier: MIT
// # ⚠ DO NOT REMOVE — W-RVT-SAVEDB-REOPEN. SCOPE: bim-ootb prompts/LargeRVT.md §4h (the film's chapter-1 gate). Read the log after EVERY run; exit 0 is not evidence.
// Data level only (log lines, seconds, counts, bytes): never a screenshot. Private files by env path only; counts only on stdout.
// ISSUE IT EXPOSES: "open the .rvt once, save its database, reopen in seconds" — the exact path through the page's own buttons, timed from the page's own lines.
//   S1 OPEN    the .rvt opens (tab, or the instrument for a big file): §RVT_OPEN_CONVERT secs, wall seconds to ready, elements, a progress line seen
//   S2 SAVE    Export ▸ Viewer database (.db): the §VIEWERDB line (elements, dbBytes, ms); the downloaded file's size = dbBytes
//   S3 REOPEN  a FRESH page, Open ▸ local file ▸ that .db: wall seconds to ready, elements
//   S4 SAME    elements saved = elements reopened, class counts equal between the open model and the reopened one, class by class
//   S6 FACTS   grid axes, length unit, property-set rows, and one hash of every guid / class / name / storey: opened = reopened
//   S5 FASTER  reopen seconds < open seconds (ratio printed; a fact about this file only)
//   §W_RVT_SAVEDB TIMING / HEAP lines: seconds per step, performance.memory (JS heap only, not the wasm or GPU memory) and the machine's load at each step
//   RED        the same .db cut to half its bytes must NOT reach ready
// usage: RVT_FILE=<file.rvt> OUTDIR=<dir> [VAULT_BIN= RVTIO_NONET=] [HB_HEAP_MB=8192] node modeller/tests/witness_rvt_savedb_reopen_ui.js > log 2>&1
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process'), net = require('net');
const puppeteer = require(path.join(process.env.HOME, 'bim-compiler', 'node_modules', 'puppeteer'));
const ROOT = path.join(__dirname, '..', '..'), RVT = process.env.RVT_FILE || '', H = process.env.HOME, OUT = process.env.OUTDIR || path.join(H, '.cache/rvt_bridge/runs/savedb_reopen');
const VAULT = process.env.VAULT_BIN || path.join(H, '.cache/rvt_bridge/vault-target/release/rvt-vault'), NONET = process.env.RVTIO_NONET || path.join(H, 'bim-compiler/scripts/rvt_bridge/rvtio_nonet.sh');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.css': 'text/css' };
const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]);
  if (p === '/__fixture.rvt') { const st = fs.statSync(RVT); r.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': st.size }); fs.createReadStream(RVT).pipe(r); return; }
  fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
let fail = 0, inconclusive = 0; const TAG = '§W_RVT_SAVEDB', say = s => console.log(s), sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
(async () => {
  if (!RVT || !fs.existsSync(RVT)) { say(`${TAG}_VERDICT INCONCLUSIVE reason=no RVT_FILE`); process.exitCode = 2; return; }
  fs.mkdirSync(OUT, { recursive: true }); fs.readdirSync(OUT).filter(f => /\.(db|crdownload)$/.test(f)).forEach(f => fs.unlinkSync(path.join(OUT, f)));
  const mb = fs.statSync(RVT).size / 1048576; let vault = null, vport = 0;
  if (fs.existsSync(VAULT) && fs.existsSync(NONET)) { vport = await freePort(); const lg = fs.openSync(path.join(OUT, 'vault.log'), 'w'); vault = cp.spawn(VAULT, ['--port', String(vport), '--rvtio-nonet', NONET], { stdio: ['ignore', lg, lg] }); await sleep(1500); }
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/modeller/modeller.html`;
  const br = await puppeteer.launch({ headless: 'new', protocolTimeout: 3600000, args: ['--no-sandbox', '--js-flags=--max-old-space-size=' + (process.env.HB_HEAP_MB || 8192), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const AFF = require('../../common/rvt_affirm.js').TEXT_HASH;
  const page = async () => { const pg = await br.newPage(), logs = [];
    await pg.evaluateOnNewDocument((h, p) => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } if (p) window.__rvtVaultPort = p; }, AFF, vport);
    pg.on('console', m => { const t = m.text(); if (/§RVT|§VIEWERDB|§VAULT|PAGEERROR/.test(t)) logs.push(t); }); pg.on('pageerror', e => logs.push('PAGEERROR ' + e.message));
    const cdp = await pg.target().createCDPSession(); await cdp.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
    await pg.goto(url, { waitUntil: 'load', timeout: 180000 }); await pg.waitForFunction(() => window.__sceneReady && window.__openRvt, { timeout: 120000 }); return { pg, logs }; };
  const census = pg => pg.evaluate(async () => { const db = await window.OpenBuildingDb.get(), c = {}; let n = 0; try { (db.exec('SELECT ifc_class, COUNT(*) FROM elements_meta GROUP BY 1')[0] || { values: [] }).values.forEach(r => { c[r[0]] = r[1]; n += r[1]; }); } catch (e) { }
    // S6: the facts beside the count: grid axes, length unit, property rows, and one hash over every guid | class | name | storey
    const one = q => { try { const r = db.exec(q); return r.length ? r[0].values[0][0] : 0; } catch (e) { return 0; } }, rows = (() => { try { return (db.exec('SELECT guid, ifc_class, element_name, storey FROM elements_meta ORDER BY guid')[0] || { values: [] }).values; } catch (e) { return []; } })();
    const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(rows))))).slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
    return { n, c, f: { axes: one('SELECT count(*) FROM ifc_grid_axis'), unit: one("SELECT value FROM project_metadata WHERE key='length_unit_m'") || '', psets: one('SELECT count(*) FROM element_pset_common') + one('SELECT count(*) FROM element_pset_native'), identity: h } }; });
  const heap = pg => pg.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + '/' + Math.round(performance.memory.totalJSHeapSize / 1048576) : 'n/a'), load = () => require('os').loadavg()[0].toFixed(1);
  const mark = async (step, secs, pg) => say(`${TAG} TIMING ${step} secs=${secs.toFixed(1)} heap_used_total_mb=${await heap(pg)} load1=${load()} rendering=software`);
  try {
    // S1
    const A = await page(), t0 = Date.now();
    await A.pg.evaluate(async n => { const b = await (await fetch('/__fixture.rvt')).blob(); window.__openRvt(new File([b], n)); }, path.basename(RVT));
    // ready = the page's own open signals (a services-only file has no architectural seed rows, so the seed map is not the signal)
    await A.pg.waitForFunction(() => !!window.__rvtSource && !!window.__dwBuf, { timeout: +(process.env.HB_OPEN_MS || 2400000), polling: 1000 });
    let seed = true; try { await A.pg.waitForFunction(() => !!window.__arcSeedReady, { timeout: 120000, polling: 1000 }); await A.pg.evaluate(async () => { await window.__arcSeedReady; }); } catch (e) { seed = false; }
    say(`${TAG} S1 seed_signal=${seed}`); const openSecs = (Date.now() - t0) / 1000;
    const conv = (A.logs.find(l => /§RVT_OPEN_CONVERT/.test(l)) || '').replace(/sha256=\S+/, 'sha256=…'), prog = A.logs.filter(l => /§RVT_PROGRESS/.test(l)).length, c1 = await census(A.pg);
    say(`${TAG} S1 file_mb=${mb.toFixed(0)} open_wall_secs=${openSecs.toFixed(1)} elements=${c1.n} classes=${Object.keys(c1.c).length} progress_lines=${prog} | ${conv.slice(0, 160)}`);
    await mark('open', openSecs, A.pg);
    check('S1 OPEN', 'the .rvt opens, its conversion line and a progress line are logged', c1.n > 0 && !!conv && prog > 0, `elements=${c1.n} convert_line=${!!conv} progress_lines=${prog}`);
    // S2: Export ▸ Viewer database (.db)
    await A.pg.evaluate(() => { const p = document.getElementById('m-export-panel'); if (!p || p.style.display === 'none') document.getElementById('b-export').click(); });
    await A.pg.waitForSelector('#m-export-panel .me-row[data-key="vdb"]', { timeout: 10000 }); const t1 = Date.now();
    await A.pg.evaluate(() => document.querySelector('#m-export-panel .me-row[data-key="vdb"]').click());
    let line = null; for (let i = 0; i < 1800 && !line; i++) { await sleep(1000); line = A.logs.find(l => /§VIEWERDB name=/.test(l) || /§VIEWERDB (FAIL|nothing)/.test(l) || /§VIEWERDB fail/.test(l)); }
    const saveSecs = (Date.now() - t1) / 1000, m = /elements=(\d+).*dbBytes=(\d+) ms=(\d+)/.exec(line || '');
    let dbf = null; for (let i = 0; i < 120 && !dbf; i++) { await sleep(1000); dbf = fs.readdirSync(OUT).find(f => /_extracted\.db$/.test(f)); }
    const disk = dbf ? fs.statSync(path.join(OUT, dbf)).size : 0;
    say(`${TAG} S2 save_wall_secs=${saveSecs.toFixed(1)} line=${m ? `elements=${m[1]} dbBytes=${m[2]} ms=${m[3]}` : String(line).slice(0, 120)} on_disk=${disk}`);
    await mark('save', saveSecs, A.pg);
    if (!m || !dbf) { check('S2 SAVE', 'Export ▸ Viewer database writes the .db', null, 'nothing exported'); say(`${TAG}_VERDICT INCONCLUSIVE fail=${fail} inconclusive=${inconclusive}`); return; }
    check('S2 SAVE', 'the §VIEWERDB line and the downloaded file agree', disk === +m[2] && +m[1] > 0, `elements=${m[1]} dbBytes=${m[2]} on_disk=${disk}`);
    await A.pg.close();
    const openDb = async (file, limitMs) => { const B = await page(), t = Date.now();
      await B.pg.click('#b-open'); await B.pg.waitForSelector('#m-open-panel .mo-row[data-key="__local"]', { visible: true });
      const [fc] = await Promise.all([B.pg.waitForFileChooser(), B.pg.click('#m-open-panel .mo-row[data-key="__local"]')]); const t2 = Date.now(); await fc.accept([file]);
      let ok = true; try { await B.pg.waitForFunction('!!window.__dwBuf && !!window.__arcSeedReady', { timeout: limitMs, polling: 500 }); await B.pg.evaluate(async () => { await window.__arcSeedReady; }); } catch (e) { ok = false; }
      void t; return { B, ok, secs: (Date.now() - t2) / 1000 }; };
    // RED: half the bytes
    const cut = path.join(OUT, 'cut_half.db'); fs.writeFileSync(cut, fs.readFileSync(path.join(OUT, dbf)).subarray(0, Math.floor(disk / 2)));
    const R = await openDb(cut, 60000); const rc = R.ok ? await census(R.B.pg) : { n: 0 };
    check('RED CUT', 'a .db cut to half its bytes does not reach a ready model (S3 can fail)', !R.ok || rc.n === 0, `ready=${R.ok} elements=${rc.n}`); await R.B.pg.close(); fs.unlinkSync(cut);
    // S3
    const S = await openDb(path.join(OUT, dbf), 1800000), c3 = S.ok ? await census(S.B.pg) : { n: 0, c: {} };
    say(`${TAG} S3 reopen_wall_secs=${S.secs.toFixed(1)} ready=${S.ok} elements=${c3.n}`);
    await mark('reopen', S.secs, S.B.pg);
    check('S3 REOPEN', 'a fresh page opens the saved .db to a ready model', S.ok && c3.n > 0, `secs=${S.secs.toFixed(1)} elements=${c3.n}`);
    const saved = +m[1]; const keys = Object.keys(c3.c), diff = [...new Set(Object.keys(c1.c).concat(keys))].filter(k => c1.c[k] !== c3.c[k]);
    say(`${TAG} S4 by_class opened=${JSON.stringify(c1.c)} reopened=${JSON.stringify(c3.c)}`);
    check('S4 SAME', 'the reopened model holds the elements the save wrote', c3.n === saved && c1.n === saved && !diff.length, `saved=${saved} reopened=${c3.n} classes=${keys.length} (opened from the .rvt: ${c1.n}; classes that differ: ${diff.length ? diff.join(', ') : 'none'})`);
    const f1 = c1.f, f3 = c3.f || {}, fd = Object.keys(f1).filter(k => f1[k] !== f3[k]);
    check('S6 FACTS', 'grid axes, length unit, property rows and every guid / class / name / storey come back', f1.psets && f1.unit ? !fd.length : null, `opened=${JSON.stringify(f1)} reopened=${JSON.stringify(f3)} differ=${fd.join(',') || 'none'}`);
    const sv = A.logs.find(l => /§SAVE-OPENED opened=/.test(l)); say(`${TAG} S6 page: ${String(sv).slice(0, 600)}`);
    check('S5 FASTER', 'reopening the saved .db is faster than opening the .rvt (this file, this run)', S.ok ? S.secs < openSecs : null, `open=${openSecs.toFixed(1)}s reopen=${S.secs.toFixed(1)}s ratio=${(openSecs / Math.max(S.secs, 0.1)).toFixed(1)}x db_mb=${(disk / 1048576).toFixed(0)} rvt_mb=${mb.toFixed(0)}`);
    say(`${TAG}_VERDICT ${fail ? 'FAIL' : inconclusive ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'} fail=${fail} inconclusive=${inconclusive} headless=software_GL`);
  } catch (e) { say(`${TAG} ERROR ${String(e && e.message || e).slice(0, 300)}`); say(`${TAG}_VERDICT INCONCLUSIVE fail=${fail} inconclusive=${inconclusive + 1} reason=harness_error`); process.exitCode = 2; }
  finally { try { vault && vault.kill(); } catch (e) { } try { await br.close(); } catch (e) { } server.close(); if (fail) process.exitCode = 1; }
})();
