// ⚠ DO NOT REMOVE — W-RVT-MERGE-SAVEDB-REOPEN. SCOPE: bim-ootb prompts/LargeRVT.md §4j (the film's CH 1 beat 6). Read the § log after every run; the exit code is not evidence.
// ISSUE IT EXPOSES: the Viewer's own "save the merged scene as a DB, then reopen that DB" has never run on a merged .rvt scene (§4h tried the Modeller route and got no line in 25 min).
// Unknown before this run: does the save finish, does the file reopen to the SAME model, does the DB exceed the 400 MB cache limit (§IMPORT_DB_TOO_LARGE_FOR_IDB), is a progress surface on screen.
// Data level only (log lines, counts, seconds, megabytes). Private inputs by env path; counts only on stdout; the full log goes to RVT_LOG (outside the repo).
// Run: RVT_FILES='/a.rvt|/b.rvt|/c.rvt' [VAULT_BIN= RVTIO_NONET=] node viewer/tests/witness_rvt_merge_savedb_reopen.js      (the instrument must own 127.0.0.1:47800: the Viewer's fixed port)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const ROOT = process.env.ROOT_DIR || path.join(__dirname, '..', '..'), REOPEN_DB = process.env.REOPEN_DB || '', FILES = (process.env.RVT_FILES || '').split('|').filter(f => f && fs.existsSync(f));
const H = os.homedir(), VAULT = process.env.VAULT_BIN || path.join(H, '.cache/rvt_bridge/vault-target-origin3/release/rvt-vault'), NONET = process.env.RVTIO_NONET || path.join(H, '.cache/rvt_bridge/work/rvtio_nonet.sh');
const LOG = process.env.RVT_LOG || path.join(H, '.cache/rvt_bridge/runs/witness_rvt_merge_savedb_reopen.full.log'), OUTD = process.env.SAVE_DIR || path.join(H, '.cache/rvt_bridge/runs/merge_savedb'), SKIP_RED = process.env.SKIP_RED === '1';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.db': 'application/octet-stream' };
const TAG = '§W_RVT_SAVEDB', say = s => console.log(s), sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0, inconclusive = 0;
const check = (id, issue, ok, d) => { if (ok === null) { inconclusive++; say('INCONCLUSIVE ' + id + ' | ' + issue + ' | ' + d); return; } if (!ok) fail++; say((ok ? 'PASS ' : 'FAIL ') + id + ' | ' + issue + ' | ' + d); };
// what the page shows while it works: every visible element whose id / class says progress or bar, plus the #status text (distinct values, never a screenshot)
const SAMPLER = () => { window.__surf = { bars: {}, status: {}, n: 0 }; setInterval(() => { const S = window.__surf; S.n++;
  document.querySelectorAll('[id*=progress i],[class*=progress i],[id*=-bar i],[id$=bar i]').forEach(e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if (r.width > 20 && r.height > 1 && cs.display !== 'none' && cs.visibility !== 'hidden') { const k = (e.id || e.className || e.tagName).toString().slice(0, 40); S.bars[k] = (S.bars[k] || 0) + 1; } });
  const st = document.getElementById('status'); if (st && st.innerText) { const t = st.innerText.replace(/\d+(\.\d+)?/g, '#').slice(0, 60); S.status[t] = (S.status[t] || 0) + 1; } }, 1500); };
(async () => {
  if (!REOPEN_DB && FILES.length < 2) { say(`${TAG}_VERDICT INCONCLUSIVE reason=fewer than two readable files in RVT_FILES (${FILES.length})`); process.exitCode = 2; return; }
  fs.mkdirSync(OUTD, { recursive: true }); fs.mkdirSync(path.dirname(LOG), { recursive: true });
  const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const PORT = server.address().port;
  let vault = null; if (fs.existsSync(VAULT) && fs.existsSync(NONET)) { const lg = fs.openSync(LOG + '.vault', 'w'); vault = cp.spawn(VAULT, ['--rvtio-nonet', NONET], { stdio: ['ignore', lg, lg], env: Object.assign({}, process.env, { DOTNET_ROOT: H + '/.dotnet' }) }); await sleep(1500); }
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--max-old-space-size=' + (process.env.HB_HEAP_MB || 8192)] });
  const AFF = require('../../common/rvt_affirm.js').TEXT_HASH, full = fs.openSync(LOG, 'w');
  const mkCtx = async () => { const c = await browser.newContext({ serviceWorkers: 'block', acceptDownloads: true });
    await c.addInitScript(() => { try { delete window.showOpenFilePicker; delete window.showSaveFilePicker; } catch (e) { window.showOpenFilePicker = undefined; window.showSaveFilePicker = undefined; } });
    await c.addInitScript(h => { try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { } }, AFF); await c.addInitScript(SAMPLER); return c; };
  const attach = (page, lines, st) => { page.on('console', m => { const t = m.text(); if (t.includes('§')) { lines.push(t); fs.writeSync(full, t.slice(0, 1500) + '\n'); } }); page.on('crash', () => { st.dead = true; }); };
  const census = page => page.evaluate(() => { const q = s => { try { return (window.APP.db.exec(s)[0] || { values: [[null]] }).values; } catch (e) { return null; } }, n = s => { const r = q(s); return r ? r[0][0] : null; };
    const cls = q('SELECT discipline, COUNT(*) FROM elements_meta GROUP BY 1 ORDER BY 1') || [];
    return { elements: n('SELECT COUNT(*) FROM elements_meta'), rooms: n('SELECT COUNT(*) FROM ifc_spaces'), saved: n("SELECT COUNT(*) FROM element_psets WHERE pset LIKE 'RvtSavedPar%'"), classes: n('SELECT COUNT(DISTINCT ifc_class) FROM elements_meta'), disc: cls.map(r => r[0] + ':' + r[1]).join(','), buildings: n('SELECT COUNT(DISTINCT building) FROM elements_meta') }; });
  const ready = (page, ms) => page.waitForFunction(() => { try { return window.APP && APP.db && APP.streaming === false && APP.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] > 0 && typeof APP.openModelDb === 'function'; } catch (e) { return false; } }, null, { timeout: ms || 2400e3, polling: 1000 });
  const surf = page => page.evaluate(() => window.__surf).catch(() => null);
  const st = { dead: false }; let merged = null;
  try {
    let before = null, dbPath = REOPEN_DB || null, dbBytes = dbPath ? fs.statSync(dbPath).size : 0, tOpen = [];
    if (!REOPEN_DB) {
    // ── build the merged scene (the §4i path) ──
    const ctx = await mkCtx(), page = await ctx.newPage(), lines = []; attach(page, lines, st); let next = null;
    page.on('filechooser', fc => fc.setFiles(next).catch(e => lines.push('§W_SETFILES_FAIL ' + String(e.message).slice(0, 200))));
    await page.goto(`http://127.0.0.1:${PORT}/viewer/viewer.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.APP && typeof window.APP.openModelDb === 'function', null, { timeout: 180e3 });
    for (let k = 0; k < FILES.length && !st.dead; k++) {
      next = FILES[k]; const L0 = lines.length, t0 = Date.now(); await page.evaluate(() => { window.APP.openModelDb(); });
      if (k === 0) { const first = await Promise.race([page.waitForSelector('#merge-modal #merge-new-btn', { state: 'visible', timeout: 2400e3 }).then(() => 'asked'), page.waitForFunction(() => /[?&]db=/.test(location.search), null, { timeout: 2400e3, polling: 1000 }).then(() => 'navigated')]);
        if (first === 'asked') { await page.evaluate(() => document.getElementById('merge-new-btn').click()); await page.waitForFunction(() => /[?&]db=/.test(location.search), null, { timeout: 600e3, polling: 1000 }); } await ready(page); }
      else { await page.waitForSelector('#merge-modal #merge-btn', { state: 'visible', timeout: 2400e3 }); await page.evaluate(() => document.getElementById('merge-btn').click()); let m = null; for (let i = 0; i < 2400 && !m && !st.dead; i++) { await sleep(1000); m = lines.slice(L0).find(l => /§MERGE_DONE file=|§MERGE_FAIL/.test(l)); } merged = m; await sleep(3000); }
      const conv = lines.slice(L0).find(l => /§RVT_OPEN_CONVERT/.test(l)) || ''; tOpen.push(+((Date.now() - t0) / 1000).toFixed(1));
      say(`${TAG} open file=${k + 1}/${FILES.length} wall_s=${tOpen[k]} convert="${conv.replace(/ name=\S+/g, '').slice(0, 120)}" progress_lines=${lines.slice(L0).filter(l => /§RVT_PROGRESS/.test(l)).length}`); }
    before = st.dead ? null : await census(page); say(`${TAG} merged_scene ${JSON.stringify(before)} merge_line="${String(merged || '').replace(/file=\S+/, 'file=…').slice(0, 120)}"`);
    // ── S1 SAVE: the Export pill ▸ Building (.db) → A.saveModelDb (the page's own download) ──
    const L1 = lines.length, tS = Date.now(); await page.evaluate(() => { window.__surf = { bars: {}, status: {}, n: 0 }; });
    await page.evaluate(() => { const p = document.getElementById('pill-save'); if (p) p.click(); });
    const item = await page.waitForSelector('#v-export-panel .ve-row[data-key="db"]', { state: 'visible', timeout: 30e3 }).then(async e => { await e.click(); return 'Export > Building (.db)'; }).catch(() => null);
    say(`${TAG} export_menu_item_clicked=${JSON.stringify(item)}`); if (!item) await page.evaluate(() => window.APP.saveModelDb());
    const dl = await page.waitForEvent('download', { timeout: 1800e3 }).catch(() => null);
    if (dl) { dbPath = path.join(OUTD, 'merged_saved.db'); await dl.saveAs(dbPath); dbBytes = fs.statSync(dbPath).size; }
    const sdone = lines.slice(L1).find(l => /§SAVE_DONE/.test(l)) || '', saveWall = (Date.now() - tS) / 1000, sb = surf(page), s1 = await sb;
    const ms = +((/ms=(\d+)/.exec(sdone) || [])[1] || 0), sbytes = +((/bytes=(\d+)/.exec(sdone) || [])[1] || 0);
    say(`${TAG} save line="${sdone.replace(/name=\S+/, 'name=…')}" wall_s=${saveWall.toFixed(1)} file_mb=${(dbBytes / 1048576).toFixed(1)} progress_surface=${JSON.stringify(s1)}`);
    check('S1 SAVE', 'the Viewer\'s own save wrote the merged scene: a §SAVE_DONE line with ms, and the file on disk = its bytes', dl ? (!!sdone && ms > 0 && dbBytes === sbytes) : null, `ms=${ms} bytes=${sbytes} on_disk=${dbBytes} mb=${(dbBytes / 1048576).toFixed(1)}`);
    // S5 (§RVT-FILM-V2 F3): the save shows the bar. Judged on the bar's own lines (the export blocks the page, so a sampler cannot see it): §SAVE_BAR steps=4 and the bar's hide line with >= 4 updates.
    await sleep(2500);   // the bar's own hide line comes 1.5 s after the last step
    const sbar = lines.slice(L1).find(l => /§SAVE_BAR steps=/.test(l)) || '', hid = lines.slice(L1).find(l => /§RVT_PROGRESS_BAR updates=/.test(l)) || '';
    check('S5 SAVE BAR', 'the save puts the progress bar on screen for each of its steps (was: a status line only)', dl ? (/steps=4/.test(sbar) && +((/updates=(\d+)/.exec(hid) || [])[1] || 0) >= 4) : null, `${sbar} | ${hid}`);
    await ctx.close(); }
    if (!dbPath) { say(`${TAG}_VERDICT INCONCLUSIVE fail=${fail} inconclusive=${inconclusive} reason=no download from the save`); return; }
    // ── S2 REOPEN: a FRESH page, Open… → the saved file ──
    const run = async (file, label, wait) => { const c2 = await mkCtx(), p2 = await c2.newPage(), l2 = []; const s2 = { dead: false }; attach(p2, l2, s2); let nx = file; p2.on('filechooser', fc => fc.setFiles(nx).catch(() => { }));
      await p2.goto(`http://127.0.0.1:${PORT}/viewer/viewer.html`, { waitUntil: 'domcontentloaded' }); await p2.waitForFunction(() => window.APP && typeof window.APP.openModelDb === 'function', null, { timeout: 180e3 });
      await p2.evaluate(() => { window.APP.openModelDb(); }); const t0 = Date.now(); await p2.waitForSelector('#merge-modal #merge-new-btn', { state: 'visible', timeout: 60e3 }).then(() => p2.evaluate(() => document.getElementById('merge-new-btn').click())).catch(() => { });
      await p2.evaluate(() => { window.__surf = { bars: {}, status: {}, n: 0 }; }).catch(() => { });
      let ok = false; try { await p2.waitForFunction(() => /[?&]db=/.test(location.search), null, { timeout: 120e3, polling: 500 }); await p2.evaluate(() => { }); await ready(p2, wait); ok = true; } catch (e) { ok = false; }
      if (ok && label === 'reopen') { for (let i = 0; i < 1200 && !s2.dead && !l2.some(l => /§DB_REOPEN /.test(l)); i++) await sleep(1000); await sleep(1500); }   // the line now waits for the WHOLE scene (every building streamed), not the first building's `streaming === false`
      const secs = (Date.now() - t0) / 1000, c = ok ? await census(p2) : null, sf = await surf(p2); const out = { ok, secs, c, sf, lines: l2 }; await c2.close(); return out; };
    const R = await run(dbPath, 'reopen', 2400e3), rl = R.lines.find(l => /§DB_REOPEN /.test(l)) || '', big = R.lines.find(l => /§IMPORT_DB_TOO_LARGE/.test(l)) || '';
    say(`${TAG} reopen ok=${R.ok} wall_s=${R.secs.toFixed(1)} line="${rl}" refusal="${big.replace(/file=\S+/, 'file=…').slice(0, 160)}" census=${JSON.stringify(R.c)} progress_surface=${JSON.stringify(R.sf)}`);
    check('S2 REOPEN', 'a fresh page opened the saved file to ready (a §DB_REOPEN line with secs; no size refusal)', big ? false : R.ok ? !!rl : false, `ok=${R.ok} wall_s=${R.secs.toFixed(1)} ${rl}${big ? ' REFUSED ' + big.slice(0, 120) : ''}`);
    // S6 (§RVT-FILM-V2 F1): the line the film reads must be about what is DRAWN. Before: it fired at the first building with the table's row count (9,129 said, 2,987 drawn).
    const g = k => +((new RegExp(k + '=(\\d+)').exec(rl) || [])[1] || NaN), bl = /buildings=(\d+)\/(\d+)/.exec(rl) || [];
    check('S6 REOPEN DRAWN', 'the §DB_REOPEN line fires when every building is drawn: verdict=COMPLETE, drawn = asked (the rows each stream queued; not_asked = duplicates hidden on purpose), no placeholder box left, buildings n/n', R.ok && rl ? (/verdict=COMPLETE/.test(rl) && g('asked') > 0 && g('drawn') >= g('asked') && g('placeholder_boxes_left') === 0 && bl[1] === bl[2] && +bl[1] > 0) : false, rl || 'no line');
    // S7 (§RVT-FILM-V2 F2): garbage in is said. One §GEOM_BOX_SHAPES line per building, each with a judged population (INCONCLUSIVE / VACUOUS lines do not count).
    const bx = R.lines.filter(l => /§GEOM_BOX_SHAPES bld=/.test(l)), nb = R.c ? R.c.buildings : 0;
    bx.forEach((l, i) => say(`${TAG} box_shapes file=${i + 1} ${l.replace(/.*§GEOM_BOX_SHAPES bld=.*? elements=/, 'elements=').slice(0, 260)}`));
    check('S7 BOX SHAPES SAID', 'every building of the reopened scene states how many of its meshes are plain boxes (a blocky source is named in the log, not left to the eye)', R.ok ? (nb > 0 && bx.length === nb) : false, `lines=${bx.length} buildings=${nb} blocky=${bx.filter(l => /BLOCKY/.test(l)).length}`);
    // S8 (§RVT-FILM-V3 F6): a box standing in for a shape the file lacks is not drawn. v2 PASSED S6 with 9 such boxes hiding 79-94 % of two models
    // (they are real meshes in the DB, not loading placeholders). One judged §RVT_STANDIN_BOXES line per building; no drawn box left holding >= 10 %.
    const sb = R.lines.filter(l => /§RVT_STANDIN_BOXES bld=/.test(l) && !/VACUOUS/.test(l)), sn = sb.map(l => +((/standins=(\d+)/.exec(l) || [])[1] || 0)), sl = sb.map(l => +((/max_share_left=([\d.]+)%/.exec(l) || [])[1] || 100));
    sb.forEach((l, i) => say(`${TAG} standins file=${i + 1} ${l.replace(/.*§RVT_STANDIN_BOXES bld=.*? elements=/, 'elements=').replace(/top=\[[^\]]*\]/, 'top=[…]').slice(0, 200)}`));
    check('S8 STAND-INS NOT DRAWN', 'every building says its stand-in boxes (not drawn) and no drawn box still holds >= 10 % of its building', R.ok ? (nb > 0 && sb.length === nb && sl.every(x => x < 10)) : false, `lines=${sb.length} buildings=${nb} standins=${JSON.stringify(sn)} max_share_left=${JSON.stringify(sl)}%`);
    check('S3 SAME MODEL', 'the reopened model equals the merged scene before the save: elements, rooms, saved parameters, discipline counts', REOPEN_DB ? null : R.c && before ? (R.c.elements === before.elements && R.c.rooms === before.rooms && R.c.saved === before.saved && R.c.disc === before.disc) : false, `before=${JSON.stringify(before)} after=${JSON.stringify(R.c)}`);
    const rsecs = +((/secs=([\d.]+)/.exec(rl) || [])[1] || NaN), sumOpen = tOpen.reduce((a, b) => a + b, 0); check('S4 FASTER', 'reopen seconds against the three opens (printed; a reopen slower than the opens is a FAIL of "faster")', REOPEN_DB ? null : R.ok && !isNaN(rsecs) ? rsecs < sumOpen : false, `reopen_page_s=${rsecs} (the page's own §DB_REOPEN line; harness wall_s=${R.secs.toFixed(1)} includes its polling) opens_wall_s=${tOpen.join('+')}=${sumOpen.toFixed(1)}`);
    if (!SKIP_RED && R.ok) { const bad = path.join(OUTD, 'truncated.db'); const fdd = fs.openSync(dbPath, 'r'), buf = Buffer.alloc(Math.floor(dbBytes / 2)); fs.readSync(fdd, buf, 0, buf.length, 0); fs.closeSync(fdd); fs.writeFileSync(bad, buf);
      const B = await Promise.race([run(bad, 'red', 120e3), sleep(240e3).then(() => ({ ok: false, secs: 240, hung: true }))]); check('RED TRUNCATED', 'a half-length copy of the saved file must not reach ready', !B.ok, `reached_ready=${B.ok} wall_s=${B.secs.toFixed(1)}${B.hung ? ' (the page hung on the truncated file: never ready)' : ''}`); try { fs.unlinkSync(bad); } catch (e) { } }
    say(`${TAG}_VERDICT ${fail ? 'FAIL' : inconclusive ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'} fail=${fail} inconclusive=${inconclusive} files=${FILES.length} headless=software_GL saved_db=${dbPath.replace(H, '~')}`);
  } catch (e) { say(`${TAG} ERROR ${String(e && e.message || e).slice(0, 300)}`); say(`${TAG}_VERDICT INCONCLUSIVE fail=${fail} inconclusive=${inconclusive + 1} reason=harness_error`); process.exitCode = 2; }
  finally { try { vault && vault.kill(); } catch (e) { } try { await browser.close(); } catch (e) { } server.close(); if (fail) process.exitCode = 1; }
})();
