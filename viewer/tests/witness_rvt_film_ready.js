// ⚠ DO NOT REMOVE — W-RVT-FILM-READY. SCOPE: seven Viewer features on a building opened from Revit files (reader-made IFC) and merged. Read the § log after every run; the exit code is not evidence.
// ISSUE IT EXPOSES: on a merged scene of reader-made models, which of these work: (F1) each open shows a moving bar and the merge ends complete;
// (F2) Find: how long to its rows, its axes, and each Discipline row turns solid as many elements as it counts; (F3) the file's own rooms survive the merge
// whatever the open order; (F4) one door path between two rooms; (F5) ground shadow; (F6) night from the models' own fittings; (F7) Time Machine: a schedule,
// its drawers, and a scrub in which the count of elements shown never falls. A claim that judged nothing is INCONCLUSIVE, never PASS.
// Data level only (log lines, renderer state, counts, ms, MB); no screenshot. Private inputs by env path; stdout carries counts only; the full page log goes to FILM_LOG (keep it outside the repo).
// (F4b) the path's reported length is the length of the line drawn, on two room pairs. (F8) after Find is used and cleared, no more instances are hidden than
// before it (hidden = zero-scale and not merely culled out of frame with its own matrix saved). (F9) the same count after: a Find discipline row chosen,
// the Time Machine opened with it still chosen, scrubbed to the end, closed, Find cleared. (F9b) the other order: Find cleared while the Time Machine is open. (F9c) a discipline filter left on across the Time Machine. F7 judges the last step against scheduled minus the elements the page hides on purpose (§TM_HIDDEN_BY_DESIGN).
// (F10) the Clash Matrix on the merged scene: pairs counted, the smallest pairs opened until one holds a clash of the shapes themselves (not only of their boxes), its first row tapped, and the camera moved to that clash.
// (F11) with a Find discipline row chosen, the "> ERP" button is on screen beside a cost, and nothing was pushed (the button is never pressed here).
// (M1) every table the import can create is declared in IMPORT_TABLE_MERGE and no merge names an undeclared table of an incoming model.
// (M2) red control, FILM_BREAK=nomap: `ifc_spaces` taken out of the declaration before each merge: M1 and F3 must FAIL.
// Route: each IFC is fetched into the page as a File flagged `_fromRvt` and handed to A._openIfcFiles: the route a .rvt takes after its conversion (viewer/rvt_open.js finish()).
// A model given as a .rvt takes the REAL route: the page's own Open… chooser, read by the local instrument (VAULT_BIN; it must own 127.0.0.1:47800).
// (F1r) every .rvt open logged its §RVT_OPEN_CONVERT and moved through at least three steps of the instrument's own progress. Not judged when every input is an IFC.
// Run: FILM_MODELS='Plumbing=/a.ifc|Electrical=/b.ifc|Structure=/c.ifc' [FILM_LOG=/x.log] [FILM_BREAK=scrub] node viewer/tests/witness_rvt_film_ready.js
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { chromium } = require(process.env.PW || (os.homedir() + '/bim-ootb/tests/node_modules/playwright'));
const { Witness } = require('../../witness_kit/contract');
const ROOT = path.join(__dirname, '..', '..');
const MODELS = (process.env.FILM_MODELS || '').split('|').filter(x => x.includes('=')).map(x => { const i = x.indexOf('='); return { label: x.slice(0, i), file: x.slice(i + 1) }; }).filter(m => fs.existsSync(m.file));
const LOG = process.env.FILM_LOG || path.join(os.homedir(), '.cache/rvt_bridge/runs/film_ready/witness.full.log');
const BREAK = process.env.FILM_BREAK || '', GPU = process.env.FILM_GL === 'gpu';   // default: software drawing
const isRvt = m => /\.rvt$/i.test(m.file), RVT = MODELS.some(isRvt), VAULT = process.env.VAULT_BIN || path.join(os.homedir(), '.cache/rvt_bridge/vault-target/release/rvt-vault');
const ONLY = (process.env.FILM_ONLY || '').split(',').filter(Boolean);   // claims to judge after F1 (red runs); empty = all. F2 is judged with F4
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.db': 'application/octet-stream' };
const TAG = '§W_RVT_FILM', sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(path.dirname(LOG), { recursive: true });
const full = fs.openSync(LOG, 'w'), say = s => { console.log(s); fs.writeSync(full, s + '\n'); };

// ── the judges: pure, so the red controls below run the same code as the claims ──
const falls = a => a.some((v, i) => i > 0 && v < a[i - 1]);
const J = {
  F1r: r => !r.length ? 'INCONCLUSIVE' : (r.every(o => o.secs > 0 && o.steps >= 3) ? 'PASS' : 'FAIL'),
  M1: r => !r.merges || !r.created ? 'INCONCLUSIVE' : (!r.absent.length && !r.undeclared.length && !r.failed.length ? 'PASS' : 'FAIL'),
  F3: r => !r.fileRooms ? 'INCONCLUSIVE' : (r.kept === r.fileRooms && r.real === r.boxed && r.real > 0 ? 'PASS' : 'FAIL'),
  F4: r => !r.fileRooms || !r.asked ? 'INCONCLUSIVE' : (r.found && r.metres > 0 && r.doors > 0 ? 'PASS' : 'FAIL'),
  F4b: r => !r.pairs || r.pairs.length < 2 ? 'INCONCLUSIVE' : (r.pairs.every(p => p.drawn > 0 && Math.abs(p.reported - p.drawn) < 0.01) ? 'PASS' : 'FAIL'),
  F7: r => !r.scheduled ? 'VACUOUS' : r.drawn.length < 2 ? 'INCONCLUSIVE' : (!falls(r.drawn) && !falls(r.placed) && r.placed[r.placed.length - 1] >= r.scheduled && r.missingAtEnd === 0 && r.drawn[r.drawn.length - 1] === r.scheduled - r.hidden ? 'PASS' : 'FAIL'),
  F8: r => !r.instances || !r.rowsChosen ? 'INCONCLUSIVE' : (r.after === r.before ? 'PASS' : 'FAIL'),
  F10: r => !r.pairs ? 'INCONCLUSIVE' : !r.withClashes ? 'VACUOUS' : (r.rows > 0 && r.detail && r.moved > 0 && r.meshTrue > 0 ? 'PASS' : 'FAIL'),
  F11: r => !r.length ? 'INCONCLUSIVE' : (r.every(x => x.button && x.cost && !x.pushed) ? 'PASS' : 'FAIL'),
  F9: r => !r.instances || !r.hiddenByRow ? 'INCONCLUSIVE' : (r.after === r.before ? 'PASS' : 'FAIL'),
};
const claims = [];
function claim(id, verdict, value) { claims.push({ claim: id, verdict, value }); say(`${TAG} ${id} ${verdict} | ${value}`); }

function rendererRss(rootPid) { let best = 0;
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue;
    try { const cmd = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (!cmd.includes('--type=renderer')) continue; let p = +d, ok = false;
      for (let i = 0; i < 6 && p > 1; i++) { p = +(/PPid:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p}/status`, 'utf8')) || [])[1]; if (p === rootPid) { ok = true; break; } }
      if (ok) best = Math.max(best, +(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${d}/status`, 'utf8')) || [0, 0])[1]); } catch (e) { /* gone */ } }
  return Math.round(best / 1024); }

(async () => {
  if (MODELS.length < 2) { say(`${TAG}_VERDICT INCONCLUSIVE reason=fewer than two readable files in FILM_MODELS (${MODELS.length})`); process.exitCode = 2; return; }
  const server = http.createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); const m = /^\/__film\/(\d+)$/.exec(p);
    if (m) { r.writeHead(200, { 'Content-Type': 'application/x-step' }); fs.createReadStream(MODELS[+m[1]].file).pipe(r); return; }
    fs.readFile(path.join(ROOT, p), (e, b) => { if (e) { r.writeHead(404); r.end('404'); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const PORT = server.address().port;
  const tag = '--rvt-witness-tag=' + process.pid;
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    env: GPU ? Object.assign({}, process.env, { __EGL_VENDOR_LIBRARY_FILENAMES: '/usr/share/glvnd/egl_vendor.d/10_nvidia.json' }) : undefined,
    args: [...(GPU ? ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--disable-gpu', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--enable-precise-memory-info', '--js-flags=--max-old-space-size=' + (process.env.HB_HEAP_MB || 8192), tag] });
  let pid = 0; for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const c = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (c.includes(tag) && !c.includes('--type=')) { pid = +d; break; } } catch (e) { } }
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 720 } });
  // the page's own progress surfaces, read where they are drawn. BAR: a visible bar element (the IFC import's, or the .rvt reader's) and its width; each new (width, text) is one step.
  // STATUS: the status line's "(N%)", which the Viewer writes where it has no bar element (viewer/import.js _pctText).
  await ctx.addInitScript(() => { let lb = '', ls = ''; setInterval(() => {
    const b = document.getElementById('import-progress-bar') || document.querySelector('#rvt-progress .rvt-progress-fill'), s = document.getElementById('status'), txt = s ? s.textContent : '';
    if (b && b.getBoundingClientRect().width + b.parentElement.getBoundingClientRect().width > 0) { const k = b.style.width + ' ' + txt; if (k !== lb) { lb = k; console.log('§W_BAR width=' + b.style.width + ' text=' + txt); } }
    const m = /\((\d+)%\)/.exec(txt); if (m && m[1] !== ls) { ls = m[1]; console.log('§W_STATUS pct=' + m[1] + ' text=' + txt); } }, 100); });
  let vault = null;
  if (RVT) {
    if (!fs.existsSync(VAULT)) { say(`${TAG}_VERDICT INCONCLUSIVE reason=no instrument at VAULT_BIN`); process.exitCode = 2; await browser.close(); server.close(); return; }
    const lg = fs.openSync(LOG + '.vault', 'w'); vault = cp.spawn(VAULT, ['--allow-origin', `http://127.0.0.1:${PORT}`], { stdio: ['ignore', lg, lg] }); process.on('exit', () => vault.kill()); await sleep(1500);
    await ctx.addInitScript(h => { delete window.showOpenFilePicker; try { localStorage.setItem('bimootb_rvt_affirm_v1', JSON.stringify({ v: 1, textHash: h, at: 'witness' })); } catch (e) { /* opaque origin */ } }, require('../../common/rvt_affirm.js').TEXT_HASH);
  }
  const page = await ctx.newPage(), lines = []; let peak = 0, now = 0, dead = false, nextPick = null;
  page.on('filechooser', fc => fc.setFiles(nextPick).catch(e => lines.push('§W_SETFILES_FAIL ' + String(e.message).slice(0, 200))));
  const timer = setInterval(() => { now = rendererRss(pid); peak = Math.max(peak, now); }, 500);
  page.on('console', m => { const t = m.text(); if (t.includes('§')) { lines.push(t); fs.writeSync(full, t.slice(0, 1500) + '\n'); } });
  page.on('crash', () => { dead = true; }); page.on('pageerror', e => { lines.push('§W_PAGEERROR ' + e.message); fs.writeSync(full, '§W_PAGEERROR ' + String(e.message).slice(0, 400) + '\n'); });
  const since = (i, re) => lines.slice(i).find(l => re.test(l));
  const waitLine = async (i, re, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms && !dead) { const l = since(i, re); if (l) return l; await sleep(250); } return null; };
  const quiet = async (ms, max) => { const t0 = Date.now(); let n = lines.length, q = Date.now(); while (Date.now() - t0 < max && !dead) { await sleep(250); if (lines.length !== n) { n = lines.length; q = Date.now(); } else if (Date.now() - q >= ms) return; } };
  const settled = async () => { let stable = 0; const t0 = Date.now(); while (stable < 5) { if (dead) throw new Error('tab died'); if (Date.now() - t0 > 2400e3) throw new Error('load did not settle');
    let ok = false; try { ok = await page.evaluate(() => { const A = window.APP; return !!(A && A.db && A.db.exec('SELECT COUNT(*) FROM elements_meta')[0].values[0][0] > 0 && !A.streaming && !(A._mergePending || []).length && A.buildingsRendered && A.buildingsRendered.size >= Object.keys(A.buildingCentres).length); }); } catch (e) { /* navigating */ }
    stable = ok ? stable + 1 : 0; await sleep(1000); } };
  const q = sql => page.evaluate(s => { try { const r = window.APP.db.exec(s); return r.length ? r[0].values : []; } catch (e) { return null; } }, sql);
  const one = async sql => { const r = await q(sql); return r && r.length ? r[0][0] : 0; };
  const num = (l, re) => { const m = re.exec(l || ''); return m ? +m[1] : null; };
  const frame = dirtyShadow => page.evaluate(d => { const A = window.APP, gl = A.renderer.getContext(), px = new Uint8Array(4), t = [];
    const start = performance.now(); for (let i = 0; i < 20 && (i < 3 || performance.now() - start < 60e3); i++) { const t0 = performance.now(); if (d) A.renderer.shadowMap.needsUpdate = true; A.renderer.render(A.scene, A.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - t0); }
    t.sort((a, b) => a - b); return { n: t.length, ms: Math.round((t[(t.length - 1) >> 1] + t[t.length >> 1]) / 2), tris: A.renderer.info.render.triangles }; }, dirtyShadow);
  const section = async (id, fn) => { if (ONLY.length && ONLY.indexOf(id) < 0) return; if (dead) { claim(id, 'INCONCLUSIVE', 'the tab is gone'); return; } try { await fn(); } catch (e) { claim(id, 'INCONCLUSIVE', 'harness: ' + String(e && e.message || e).split('\n')[0].slice(0, 200)); } };

  // instances hidden now (the Find panel's own overlay meshes excluded). `lost` = zero-scale and not just culled out of frame with a real matrix saved for its return
  const hiddenInstances = () => page.evaluate(() => { const A = window.APP, m = new THREE.Matrix4(), flat = k => Math.hypot(k[0], k[1], k[2], k[4], k[5], k[6], k[8], k[9], k[10]) === 0; let n = 0, zero = 0, lost = 0;
    A.scene.traverse(o => { if (!o.isInstancedMesh || (o.userData && (o.userData._shapeOverlay || o.userData._hlOverlay))) return; const t = A._instanceMeta && A._instanceMeta[o.id]; if (!t) return;
      t.forEach((e, i) => { o.getMatrixAt(i, m); n++; if (!flat(m.elements)) return; zero++; if (!(e._dlodHid && e._origMatrix && !flat(e._origMatrix.elements))) lost++; }); });
    return { n, zero, lost, dlod: !!A._dlodEnabled }; });

  try {
    say(`${TAG} stage models=${MODELS.map(m => m.label).join('+')} ifc_mb=${MODELS.map(m => Math.round(fs.statSync(m.file).size / 1048576)).join(',')} break=${BREAK || 'none'}`);
    await page.goto(`http://127.0.0.1:${PORT}/viewer/viewer.html?blank=1`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.APP && APP._SQL && typeof APP._openIfcFiles === 'function' && typeof APP.importMultiIFC === 'function', null, { timeout: 180e3 });
    say(`${TAG} renderer=${await page.evaluate(() => { const g = window.APP.renderer.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'unknown'; })}`);
    // ── F1 LOAD ──
    const opens = [], rvtOpens = []; let boxedExpected = 0, roomsExpected = 0;
    for (let k = 0; k < MODELS.length; k++) {
      const L0 = lines.length, t0 = Date.now(), before = k ? await one('SELECT COUNT(*) FROM elements_meta') : 0; peak = 0;
      if (isRvt(MODELS[k])) { nextPick = MODELS[k].file; await page.evaluate(() => { window.APP.openModelDb(); }); }
      else await page.evaluate(([i, name]) => { (async () => { const b = await (await fetch('/__film/' + i)).blob(); const f = new File([b], name + '.ifc', { type: 'application/x-step' }); f._fromRvt = true; await window.APP._openIfcFiles([f]); })().catch(e => console.log('§W_OPEN_FAIL ' + e.message)); }, [k, MODELS[k].label]);
      if (k) { await page.waitForSelector('#merge-modal #merge-btn', { state: 'visible', timeout: 2400e3 });
        if (BREAK === 'nomap') await page.evaluate(() => { delete window.IMPORT_TABLE_MERGE.ifc_spaces; });
        await page.click('#merge-btn', { timeout: 1200e3 }); /* a click waits for two stable frames: ~15 s each on software GL with three models in */ if (!await waitLine(L0, /§MERGE_DONE|§MERGE_FAIL|§MERGE_SPLIT_DONE|§MERGE_SPLIT_FAIL/, 2400e3)) throw new Error('no merge line'); }
      else await page.waitForFunction(() => /[?&]db=/.test(location.search), null, { timeout: 2400e3, polling: 1000 });
      await settled();
      const secs = (Date.now() - t0) / 1000, heap = await page.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1048576));
      const seg = lines.slice(L0), bars = new Set(seg.filter(l => l.startsWith('§W_BAR'))), widths = new Set([...bars].map(l => l.split(' text=')[0])), pcts = new Set(seg.filter(l => l.startsWith('§W_STATUS')).map(l => l.split(' text=')[0]));
      const sp = seg.find(l => /§IMPORT_SPACES_DB/.test(l)); roomsExpected += num(sp, /spaces=(\d+)/) || 0;
      const after = await one('SELECT COUNT(*) FROM elements_meta'), blds = await page.evaluate(() => Object.keys(window.APP.buildingCentres).length);
      const barLeft = await page.evaluate(() => { const b = document.getElementById('import-progress-bar'); return !!(b && b.parentElement.getBoundingClientRect().width > 0); });
      if (isRvt(MODELS[k])) { const cv = seg.find(l => /§RVT_OPEN_CONVERT/.test(l)), sb = seg.filter(l => /§RVT_STANDIN_BOXES bld=/.test(l) && !/VACUOUS/.test(l)).pop(), steps = new Set(seg.filter(l => /§RVT_PROGRESS kind=/.test(l)).map(l => (/phase=\S+( stage=\S+)?/.exec(l) || /stage=\S+/.exec(l) || [''])[0])).size;
        rvtOpens.push({ secs: num(cv, /secs=([\d.]+)/), steps }); say(`${TAG} F1r open=${k + 1} model=${MODELS[k].label} read_secs=${num(cv, /secs=([\d.]+)/)} progress_steps=${steps} standins_not_drawn=${num(sb, /standins=(\d+)/)}`); }
      opens.push({ barLeft, secs, widths: widths.size, pcts: pcts.size, added: after - before, blds });
      say(`${TAG} F1 open=${k + 1}/${MODELS.length} model=${MODELS[k].label} secs=${secs.toFixed(1)} bar_positions=${widths.size} status_pct_steps=${pcts.size} elements=${before}->${after} buildings=${blds} heap_mb=${heap} peak_renderer_mb=${peak} rss_after_mb=${now} file_rooms=${num(sp, /spaces=(\d+)/) || 0}`);
    }
    const mc = [...lines].reverse().find(l => /§MERGE_CONTRACT buildings=/.test(l)) || '';
    claim('F1', opens.every((o, k) => o.widths >= 3 && !o.barLeft && o.added > 0 && o.blds === k + 1) && /verdict=COMPLETE/.test(mc) ? 'PASS' : 'FAIL',
      `opens=${opens.length} total_secs=${opens.reduce((a, o) => a + o.secs, 0).toFixed(0)} secs=${opens.map(o => o.secs.toFixed(0)).join(',')} bar_positions=${opens.map(o => o.widths).join(',')} status_pct_steps=${opens.map(o => o.pcts).join(',')} bar_left_on_screen=${opens.map(o => o.barLeft).join(',')} bar_element_in_viewer_html=${fs.readFileSync(path.join(ROOT, 'viewer/viewer.html'), 'utf8').includes('import-progress-bar')} buildings=${opens[opens.length - 1].blds} merge_contract=${(/verdict=(\w+)/.exec(mc) || [])[1] || 'NO LINE'}`);
    if (RVT) claim('F1r', J.F1r(rvtOpens), `rvt_opens=${rvtOpens.length} read_secs=${rvtOpens.map(o => o.secs).join(',')} progress_steps=${rvtOpens.map(o => o.steps).join(',')}`);
    const rows = async t => (await q('SELECT COUNT(*) FROM "' + t + '"') || [['no table']])[0][0];
    say(`${TAG} scene_tables rel_fills_host=${await rows('rel_fills_host')} storey_elevation=${await rows('storey_elevation')} element_surfaces=${await rows('element_surfaces')} element_pset_common=${await rows('element_pset_common')} ifc_spaces=${await rows('ifc_spaces')}`);
    // ── M1 every table declared ──
    await section('M1', async () => {
      const created = [...new Set([...fs.readFileSync(path.join(ROOT, 'viewer/import_db_builder.js'), 'utf8').matchAll(/CREATE TABLE (?:IF NOT EXISTS )?(\w+)/g)].map(m => m[1]))];
      const declared = await page.evaluate(() => Object.keys(window.IMPORT_TABLE_MERGE || {}));
      const ls = lines.filter(l => /§MERGE(_SPLIT)?_TABLES /.test(l) && / undeclared=/.test(l));
      const list = key => [...new Set(ls.flatMap(l => JSON.parse((new RegExp(' ' + key + '=(\\[[^\\]]*\\])').exec(l) || [0, '[]'])[1])))];
      const r = { merges: ls.length, created: created.length, absent: declared.length ? created.filter(t => declared.indexOf(t) < 0 && !(BREAK === 'nomap' && t === 'ifc_spaces')) : created, undeclared: list('undeclared'), failed: list('failed') };
      claim('M1', J.M1(r), `merge_lines=${r.merges} created_by_import=${r.created} declared=${declared.length} absent=[${r.absent}] undeclared=[${r.undeclared}] carried_but_failed=[${r.failed}] per_merge=${ls.map(l => (/carried=(\d+) rebuilt=(\d+) skipped=(\d+)/.exec(l) || []).slice(1).join('/')).join(',')}`);
    });

    // ── F3 ROOMS (before Find is ever opened: what the merge itself left in the scene) ──
    await section('F3', async () => {
      const kept = await one('SELECT COUNT(*) FROM ifc_spaces');
      boxedExpected = await one('SELECT COUNT(*) FROM ifc_spaces WHERE center_x IS NOT NULL AND size_x>0 AND size_y>0');
      const real = await one("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace' AND guid NOT LIKE 'RM\\_%' ESCAPE '\\'");
      const compiled = await one("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace' AND guid LIKE 'RM\\_%' ESCAPE '\\'");
      const r = { fileRooms: roomsExpected, kept, boxed: boxedExpected, real };
      claim('F3', J.F3(r), `file_rooms_stated_by_imports=${roomsExpected} ifc_spaces_in_scene=${kept} with_a_box=${boxedExpected} real_rooms_in_scene=${real} compiled_rooms=${compiled}`);
    });

    // ── F2 FIND, with F4 PATH on its Room axis (the Phase axis is visited last, after F7: its first visit builds the 4D timeline) ──
    let axes = [];
    const axisNow = () => page.evaluate(() => { const b = document.getElementById('find-axis-toggle'); return b ? b.getAttribute('data-axis') : null; });
    const rowsNow = () => page.evaluate(() => ({ all: document.querySelectorAll('.find-tree-row').length, top: document.querySelectorAll('.find-tree-row[data-find-parent]').length }));
    const openFind = () => page.evaluate(async () => { const t0 = performance.now(); window.APP.openFindPanel(''); while (!document.querySelector('.find-tree-row') && performance.now() - t0 < 120e3) await new Promise(r => setTimeout(r, 5)); return { ms: Math.round(performance.now() - t0), rows: document.querySelectorAll('.find-tree-row').length }; });
    const nextAxis = async () => { const L0 = lines.length, t0 = Date.now(); await page.evaluate(() => document.getElementById('find-axis-toggle').dispatchEvent(new PointerEvent('pointerup', { bubbles: true })));
      const call = Date.now() - t0; const ax = await axisNow(); if (ax === 'room') await waitLine(L0, /§FIND_ENSURE_ROOMS/, 600e3); await quiet(2000, 120e3);
      return { axis: ax, ms: num(since(L0, /_setTreeMode\(\w+\) total_ms=/), /total_ms=([\d.]+)/) || call, rows: await rowsNow() }; };
    await section('F4', async () => {
      const h0 = await hiddenInstances();
      say(`${TAG} F8 before_find instances=${h0.n} zero_scale=${h0.zero} hidden=${h0.lost} dlod_on=${h0.dlod}`);
      let rowsChosen = 0; const pairs = [];
      const first = await openFind(); await quiet(1500, 60e3);
      await page.evaluate(() => window.APP.openFindPanel('')); await quiet(1000, 30e3);
      const second = await openFind(); await quiet(1500, 60e3);
      axes = ((/available=([\w,]+)/.exec([...lines].reverse().find(l => /§LENS_AXES/.test(l)) || '') || [])[1] || '').split(',').filter(Boolean);
      say(`${TAG} F2 find_open_ms first=${first.ms} (loads the Find code) second=${second.ms} rows=${second.rows} axes=${axes.join(',')} axis_now=${await axisNow()} top_rows=${(await rowsNow()).top}`);
      const erpRows = []; let discRows = [], path4 = { fileRooms: roomsExpected, asked: false, found: false, metres: 0, doors: 0 }, pathNote = 'no Room axis';
      for (let i = 1; i < axes.length && axes[i] !== 'phase'; i++) {
        const a = await nextAxis();
        say(`${TAG} F2 axis=${a.axis} switch_ms=${Math.round(a.ms)} rows=${a.rows.all} top_rows=${a.rows.top}`);
        if (a.axis === 'disc') {
          const discs = await page.evaluate(() => [...document.querySelectorAll('.find-tree-row[data-find-parent]')].map(r => ({ v: r.getAttribute('data-find-parent'), n: +((/\((\d+)\)\s*$/.exec(r.textContent) || [])[1] || 0) })));
          for (const d of discs) {
            const L0 = lines.length, t0 = Date.now();
            await page.evaluate(v => { const r = [...document.querySelectorAll('.find-tree-row[data-find-parent]')].find(x => x.getAttribute('data-find-parent') === v); [...r.children].pop().dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }, d.v);
            const l = await waitLine(L0, /§DISC_SELECT /, 600e3);
            const cost = since(L0, /§SELECT_COST /), row = { disc: d.v, shown: d.n, focus: num(l, /focus=(\d+)/), solid: num(l, /solid=(\d+)/), ms: Date.now() - t0, buildMs: num(cost, /ms=(\d+)/), heap: num(cost, /heap_mb=(\d+)/) };
            await quiet(1500, 60e3);
            const erp = await page.evaluate(() => { const b = document.getElementById('find-erp-btn'), c = document.getElementById('find-selected-cost'), k = b && b.getBoundingClientRect(); return { button: !!(k && k.width > 0 && k.height > 0), cost: c ? c.textContent.trim() : '' }; });
            erpRows.push({ disc: d.v, button: erp.button, cost: /\d/.test(erp.cost), pushed: lines.slice(L0).some(x => /§PROJ_PUSH/.test(x)) }); say(`${TAG} F11 disc_row=${d.v} erp_button_on_screen=${erp.button} cost_shown="${erp.cost}"`);
            discRows.push(row); say(`${TAG} F2 disc_row=${row.disc} count_shown=${row.shown} selected=${row.focus} solid=${row.solid} ms=${row.ms} build_ms=${row.buildMs} heap_mb=${row.heap}${l ? '' : ' NO §DISC_SELECT'}`);
            await quiet(1500, 60e3);
          }
        }
        if (a.axis === 'room') {
          const has = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Path' && x.offsetParent); if (!b) return false; b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); b.click(); return true; });
          await quiet(3000, 600e3);
          const pick = !has ? null : await page.evaluate(() => { const sel = document.getElementById('find-path-from'); if (!sel) return null; const q = s => (window.APP.dbQuery(s) || []);
            const at = {}; q("SELECT guid, parent_guid, size_x*size_y FROM spatial_structure WHERE type='IfcSpace'").forEach(r => { at[r[0]] = { st: r[1], area: r[2] || 0 }; });
            const rooms = [...sel.options].map(o => o.value).filter(v => at[v]).sort((x, y) => at[y].area - at[x].area || (x < y ? -1 : 1));
            const list = []; for (const a of rooms) { if (list.length >= 8) break; if (list.some(p => p.a === a || p.b === a)) continue; const b = rooms.find(r => r !== a && at[r].st === at[a].st && !list.some(p => p.a === r || p.b === r)); if (b) list.push({ a, b, areaA: Math.round(at[a].area), areaB: Math.round(at[b].area) }); }
            return { n: rooms.length, list }; });
          // one search through the panel; `drawn` is read off the line the page put in the scene, not off the graph
          const search = async p => { const L0 = lines.length;
            await page.evaluate(p => { const set = (id, v) => { const s = document.getElementById(id); s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); }; set('find-path-from', p.a); set('find-path-to', p.b);
              const btn = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Find Path'); btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }, p);
            const l = await waitLine(L0, /§ROOM_PATH(_NOT_FOUND|_ERR)? /, 600e3), found = !!l && / distance=/.test(l); await quiet(1000, 60e3);
            const drawn = !found ? 0 : await page.evaluate(() => { let line = null; window.APP.scene.traverse(o => { if (o.isLine && o.userData && o.userData._routeOwner === 'room') line = o; }); if (!line) return 0;
              const a = line.geometry.attributes.position; let len = 0; for (let i = 1; i < a.count; i++) len += Math.hypot(a.getX(i) - a.getX(i - 1), a.getY(i) - a.getY(i - 1), a.getZ(i) - a.getZ(i - 1)); return len; });
            return { asked: !!l, found, reported: num(l, /distance=([\d.]+)m/) || 0, hops: num(l, /hops=(\d+)/) || 0, drawn }; };
          if (pick && pick.list.length) {
            for (let i = 0; i < pick.list.length && pairs.length < 2; i++) {
              const r = await search(pick.list[i]);
              say(`${TAG} F4 geometry pair=${i + 1} found=${r.found} reported_m=${r.reported} drawn_line_m=${r.drawn.toFixed(3)} doors=${r.hops}`);
              if (r.found) pairs.push(r);
              if (i === 0) { path4 = { fileRooms: roomsExpected, asked: r.asked, found: r.found, metres: r.reported, doors: r.hops };
                const g = [...lines].reverse().find(x => /§ROOM_GRAPH\b.*nodes=/.test(x)) || '';
                pathNote = `rooms_offered=${pick.n} areas_m2=${pick.list[0].areaA},${pick.list[0].areaB} found=${r.found} length_m=${r.reported} doors=${r.hops} graph_nodes=${num(g, /nodes=(\d+)/)} graph_edges=${num(g, /edges=(\d+)/)}`; }
            }
          } else pathNote = `no pair on one storey (path_tab=${has} rooms_offered=${pick ? pick.n : 0})`;
          await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Storey' && x.offsetParent); if (b) { b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); b.click(); } });
          await quiet(2000, 120e3);
          say(`${TAG} F3 after_find_room_axis real=${await one("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace' AND guid NOT LIKE 'RM\\_%' ESCAPE '\\'")} compiled=${await one("SELECT COUNT(*) FROM spatial_structure WHERE type='IfcSpace' AND guid LIKE 'RM\\_%' ESCAPE '\\'")}`);
        }
      }
      claim('F2', !discRows.length ? 'INCONCLUSIVE' : discRows.every(r => r.shown > 0 && r.solid === r.shown) ? 'PASS' : 'FAIL',
        `open_ms=${first.ms}/${second.ms} axes=${axes.join(',')} disc_rows=${discRows.map(r => `${r.disc}:${r.shown}/${r.solid}`).join(' ') || 'none'} (count shown/solid)`);
      claim('F11', J.F11(erpRows), `rows=${erpRows.length} button_on_screen=${erpRows.filter(x => x.button).length} with_a_cost=${erpRows.filter(x => x.cost).length} no_cost=[${erpRows.filter(x => !x.cost).map(x => x.disc)}] pushes=${erpRows.filter(x => x.pushed).length}`);
      claim('F4', J.F4(path4), `rooms_source=${roomsExpected ? 'file' : 'none stated by the files'} ${pathNote}`);
      claim('F4b', J.F4b({ pairs }), `pairs=${pairs.length} reported/drawn_m=${pairs.map(p => p.reported.toFixed(2) + '/' + p.drawn.toFixed(2)).join(' ') || 'none'}`);
      rowsChosen = discRows.filter(r => r.solid > 0).length;
      await page.evaluate(() => window.APP.openFindPanel('')); await quiet(2000, 120e3);
      // the view is turned a little, as a person would: whatever culls by view runs on the cleared model
      await page.evaluate(async () => { const A = window.APP; A.camera.position.x += 0.5; if (A.controls) A.controls.update(); if (A.markDirty) A.markDirty(); await new Promise(r => setTimeout(r, 4000)); }); await quiet(2000, 120e3);
      const h1 = await hiddenInstances();
      claim('F8', J.F8({ instances: h0.n, rowsChosen, before: h0.lost, after: h1.lost }), `instances=${h1.n} hidden_before_find=${h0.lost} hidden_after_find_cleared=${h1.lost} zero_scale=${h0.zero}->${h1.zero} discipline_rows_chosen=${rowsChosen} dlod_on=${h1.dlod} (ordinary view, no Time Machine)`);
    });

    // ── F5 GROUND SHADOW ──
    await section('F5', async () => {
      const off = await frame(false), L0 = lines.length;
      await page.evaluate(() => window.toggleShadow());
      const done = await waitLine(L0, /§SHADOW_TRAVERSE done/, 600e3); await quiet(2000, 120e3);
      const s = await page.evaluate(() => { const A = window.APP; let casters = 0; A.scene.traverse(o => { if ((o.isMesh || o.isInstancedMesh || o.isBatchedMesh) && o.castShadow) casters++; });
        return { map: A.renderer.shadowMap.enabled, sun: A.sun.castShadow, ground: !!(A.ground && A.ground.visible), y: A.ground ? +A.ground.position.y.toFixed(2) : null, casters }; });
      const on = await frame(false), redraw = await frame(true);
      claim('F5', !off.tris ? 'INCONCLUSIVE' : (s.map && s.sun && s.ground && s.casters > 0 && done ? 'PASS' : 'FAIL'),
        `shadow_map=${s.map} sun_casts=${s.sun} ground_visible=${s.ground} ground_y_m=${s.y} casters=${s.casters}/${num(done, /count=(\d+)/)} frame_ms off=${off.ms} on=${on.ms} on_with_shadow_redraw=${redraw.ms} frames=${off.n}/${on.n}/${redraw.n} triangles=${on.tris}`);
      for (let i = 0; i < 3; i++) { await page.evaluate(() => window.toggleShadow()); await quiet(1500, 120e3); }
    });

    // ── F6 NIGHT ──
    await section('F6', async () => {
      const own = await one("SELECT COUNT(*) FROM elements_meta WHERE ifc_class='IfcLightFixture'"), off = await frame(false), L0 = lines.length;
      await page.evaluate(() => window.toggleNightMode());
      const l = await waitLine(L0, /§NIGHT_MODE on /, 600e3); await quiet(3000, 120e3);
      const s = await page.evaluate(() => { const A = window.APP; return { fx: (A._nightFixtures || []).length, lights: (A._nightLights || []).length, glow: (A._nightGlowMats || []).length, sun: A.sun.intensity }; });
      const on = await frame(false), src = (/source=(.*?) glowMats=/.exec(l || '') || [])[1] || 'none';
      claim('F6', !own ? 'INCONCLUSIVE' : (l && src.startsWith('IFC') && s.fx > 0 && s.glow > 0 && s.lights > 0 ? 'PASS' : 'FAIL'),
        `light_fixtures_in_scene=${own} fixtures_used=${s.fx} source=${src} live_point_lights=${s.lights} glow_materials=${s.glow} sun_intensity=${s.sun} frame_ms day=${off.ms} night=${on.ms} frames=${off.n}/${on.n}`);
      await page.evaluate(() => window.toggleNightMode()); await quiet(2000, 120e3);
    });

    // ── F7 TIME MACHINE ──
    await section('F7', async () => {
      const L0 = lines.length, t0 = Date.now(), total = await one('SELECT COUNT(*) FROM elements_meta');
      const z = await hiddenInstances();
      say(`${TAG} F7 before_time_machine instances=${z.n} zero_scale=${z.zero} hidden=${z.lost}`);
      await page.evaluate(() => window.toggleTimeMachine());
      let ops = 0; while (Date.now() - t0 < 1500e3 && !dead) { ops = await page.evaluate(() => (window.tmGetState && window.tmGetState().active) ? window.tmOpsSnapshot().length : 0); if (ops) break; await sleep(2000); }
      if (!ops) { claim('F7', 'FAIL', `no timeline after ${Math.round((Date.now() - t0) / 1000)} s status="${await page.evaluate(() => (document.getElementById('tm-status') || {}).textContent || '')}"`); return; }
      await quiet(4000, 600e3); const ready = (Date.now() - t0) / 1000;
      const drawers = await page.evaluate(async () => { const out = [];
        for (const [id, boxId] of [['tm-gantt', 'tm-gantt-box'], ['tm-dash', 'tm-dash-col']]) { const b = document.getElementById(id), box = () => document.getElementById(boxId);
          if (!b || !box()) { out.push(id + '=missing'); continue; }
          const tap = async () => { b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); await new Promise(r => setTimeout(r, 3000)); }, is = () => box().classList.contains('open');
          const was = is(); await tap(); const after = is(); if (!after) await tap();
          out.push(id + ' was_open=' + was + ' after_tap=' + after + ' open=' + is() + ' height_px=' + Math.round(box().getBoundingClientRect().height)); }
        return out; });
      const scheduled = await one("SELECT COUNT(DISTINCT output_guid) FROM kernel_ops WHERE op_type='ELEMENT_PLACE' AND undone=0");
      const tasks = await one('SELECT COUNT(*) FROM tasks'), st = await page.evaluate(() => window.tmGetState());
      const drawn = [], placed = []; let missingAtEnd = 0, notInScene = 0, noMeshWithGeometry = 0;
      for (let i = 0; i < 20 && !dead; i++) {
        const ms = st.projectStart + (st.projectEnd - st.projectStart) * i / 19;
        const s = await page.evaluate(async ([ms, last]) => { window.tmSetCursor(ms); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const A = window.APP, v = window.__tmSnapshotVisible(), vis = new Set(v.mesh), all = new Set(v.mesh);
          for (const m of [v.batched, v.instanced]) for (const id in m) for (const g in m[id]) { all.add(g); if (m[id][g]) vis.add(g); }
          A.scene.traverse(o => { if (o.userData && o.userData.guid) all.add(o.userData.guid); });
          const sch = (A.db.exec("SELECT DISTINCT output_guid FROM kernel_ops WHERE op_type='ELEMENT_PLACE' AND undone=0")[0] || { values: [] }).values.map(r => r[0]);
          let n = 0, gone = 0, none = 0; const nm = []; for (const g of sch) { if (vis.has(g)) n++; else if (all.has(g)) gone++; else { none++; nm.push(g); } }
          let withGeo = 0; const byClass = {};   // the elements with no mesh: by IFC class, and whether each has a geometry row
          if (last && nm.length) { const st = A.db.prepare('SELECT m.ifc_class, i.geometry_hash FROM elements_meta m LEFT JOIN element_instances i ON i.guid = m.guid WHERE m.guid = ?');
            nm.forEach(g => { st.bind([g]); if (st.step()) { const r = st.get(), c = r[0] + (r[1] ? ':with_geometry_row' : ':no_geometry_row'); if (r[1]) withGeo++; byClass[c] = (byClass[c] || 0) + 1; } st.reset(); }); st.free(); }
          const hid = {};   // hidden at the last step although scheduled and in the scene: by building, class, mesh kind, and whether the instance matrix is all zero
          if (last && gone) { const kind = {}; A.scene.traverse(o => { const t = o.isInstancedMesh ? A._instanceMeta && A._instanceMeta[o.id] : o.isBatchedMesh ? A._batchMeta && A._batchMeta[o.id] : null; if (!t) return;
              t.forEach((e, i) => { let z = ''; if (o.isInstancedMesh) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); const k = m.elements; z = Math.hypot(k[0], k[1], k[2], k[4], k[5], k[6], k[8], k[9], k[10]) === 0 ? ':matrix_zero' : ':matrix_set'; } (kind[e.guid] = kind[e.guid] || []).push((o.isInstancedMesh ? 'instanced' : 'batched') + z + (o.visible ? '' : ':mesh_off')); }); });
            const st = A.db.prepare('SELECT building, ifc_class FROM elements_meta WHERE guid = ?');
            sch.filter(g => !vis.has(g) && all.has(g)).forEach(g => { st.bind([g]); st.step(); const r = st.get(); st.reset(); const k = r[0] + '|' + r[1] + '|' + (kind[g] || ['mesh']).join('+'); hid[k] = (hid[k] || 0) + 1; }); st.free(); }
          return { n, placed: window.tmPlacedCount(ms), gone: last ? gone : 0, none: last ? none : 0, withGeo, byClass, hid }; }, [ms, i === 19]);
        drawn.push(s.n); placed.push(s.placed); if (i === 19) { missingAtEnd = s.gone; notInScene = s.none; noMeshWithGeometry = s.withGeo; say(`${TAG} F7 no_mesh_by_class ${JSON.stringify(s.byClass)}`); say(`${TAG} F7 hidden_at_end_by ${JSON.stringify(Object.entries(s.hid).sort((a, b) => b[1] - a[1]).slice(0, 14))}`); }
      }
      const lastHidden = (await hiddenInstances()).lost;
      if (BREAK === 'scrub' && drawn.length > 2) drawn[drawn.length >> 1] = -1;   // red control by env: one fall in the real series
      say(`${TAG} F7 scrub_drawn=${drawn.join(',')}`); say(`${TAG} F7 scrub_placed=${placed.join(',')}`);
      const seg = lines.slice(L0), pick = re => seg.filter(l => re.test(l));
      const tpl = pick(/§TPL_MODEL/)[0], bands = pick(/§GANTT storey-bands/)[0];
      say(`${TAG} F7 build_order generator_template=${(/model=(\w+)/.exec(tpl || '') || [])[1] || 'no line'} storey_bands=${num(bands, /storey-bands:\s*(\d+)/)} unmerge_lines=${pick(/§TM_UNMERGE/).length} nogeo_lines=${pick(/§4D_NOGEO/).length}`);
      pick(/§(S18_STOREY_MERGE|STOREY_DATUM|STOREY_DATUM_FRAME|GANTT_STOREY_Z|TPL_PHASE_COVERAGE|4D_BAND_MONOTONIC|TPL_CAPACITY_LEVEL|TPL_LADDER_BRIDGE)\b/).slice(0, 12).forEach(l => say(`${TAG} F7 tm_line ${/§\w+/.exec(l)[0]} ${(l.match(/\b\w+=-?[\d.]+(\/\d+)?\b/g) || []).join(' ')}`));
      const byDesign = {}; lines.forEach(l => { const m = /§TM_HIDDEN_BY_DESIGN n=(\d+) bld=(.*)$/.exec(l); if (m) byDesign[m[2]] = +m[1]; });   // one line per building streamed
      // §RVT_REFUSED_STANDIN: the reader could not read these saved shapes, and the page refuses to draw a box for them and says so on its card
      const refusedBy = {}; lines.forEach(l => { const m = /§RVT_REFUSED_STANDIN bld=(.*?) rows=\d+ refused=(\d+)/.exec(l); if (m) refusedBy[m[1]] = +m[2]; });
      const design = Object.values(byDesign).reduce((a, b) => a + b, 0), refused = Object.values(refusedBy).reduce((a, b) => a + b, 0), hidden = design + refused;
      const cpm = [...pick(/§CPM_DISPLAY on .*midair=/)].pop();
      say(`${TAG} F7 midair_played=not emitted by the page (§TM_PLAYED_LAYER is written only by scripts/lib/tm_played_layer.js:224, a node script no viewer page loads); the page's own display judge §CPM_DISPLAY midair=${num(cpm, /midair=(\d+)/)}`);
      say(`${TAG} F7 at_last_step instances_hidden=${lastHidden}`);
      const r = { scheduled, drawn, placed, missingAtEnd, hidden };
      claim('F7', J.F7(r), `tasks=${tasks} scheduled_elements=${scheduled}/${total} ready_s=${ready.toFixed(0)} days=${Math.round((st.projectEnd - st.projectStart) / 86400000)} drawers[${drawers.join(' ')}] hidden_by_design=${design}${Object.keys(byDesign).length ? '' : ' (NO §TM_HIDDEN_BY_DESIGN line)'} refused_by_the_page=${refused} expected_at_the_end=${scheduled - hidden} drawn_first=${drawn[0]} drawn_last=${drawn[drawn.length - 1]} drawn_falls=${falls(drawn)} placed_last=${placed[placed.length - 1]} placed_falls=${falls(placed)} hidden_at_end=${missingAtEnd} no_mesh_in_scene=${notInScene} (of them with a geometry row=${noMeshWithGeometry})`);
      await page.evaluate(() => window.toggleTimeMachine()); await quiet(3000, 300e3);
    });

    // ── F9 TIME MACHINE OPENED WHILE A FIND ROW IS CHOSEN ──
    const visibleFind = () => page.evaluate(() => [...document.querySelectorAll('.find-tree-row')].some(r => r.getBoundingClientRect().height > 0));
    const chooseRow = async () => {
      await page.evaluate(async () => { window.APP.openFindPanel(''); const t0 = performance.now(); while (!document.querySelector('.find-tree-row') && performance.now() - t0 < 120e3) await new Promise(r => setTimeout(r, 50)); });
      await quiet(2000, 120e3);
      for (let i = 0; i < 5; i++) { if (await page.evaluate(() => { const b = document.getElementById('find-axis-toggle'); return b && b.getAttribute('data-axis'); }) === 'disc') break;
        await page.evaluate(() => document.getElementById('find-axis-toggle').dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))); await quiet(3000, 600e3); }
      const L0 = lines.length;   // the smallest discipline row: it hides the most
      const v = await page.evaluate(() => { const rows = [...document.querySelectorAll('.find-tree-row[data-find-parent]')].map(r => ({ r, n: +((/\((\d+)\)\s*$/.exec(r.textContent) || [])[1] || 0) })).filter(x => x.n > 0).sort((a, b) => a.n - b.n);
        if (!rows.length) return null; [...rows[0].r.children].pop().dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return { disc: rows[0].r.getAttribute('data-find-parent'), n: rows[0].n }; });
      if (v) { const h = (await hiddenInstances()).lost, t0 = Date.now(); await waitLine(L0, /§DISC_SELECT /, 600e3); while ((await hiddenInstances()).lost === h && Date.now() - t0 < 120e3 && !dead) await sleep(1000); }
      await quiet(2000, 120e3); return v; };
    const clearFind = async () => { if (!await visibleFind()) { await page.evaluate(() => window.APP.openFindPanel('')); await quiet(2000, 120e3); }
      await page.evaluate(() => window.APP.openFindPanel('')); await quiet(3000, 120e3); };
    const turn = async () => { await page.evaluate(async () => { const A = window.APP; A.camera.position.x += 0.5; if (A.controls) A.controls.update(); if (A.markDirty) A.markDirty(); await new Promise(r => setTimeout(r, 4000)); }); await quiet(2000, 120e3); };
    for (const [id, clearWhileOpen] of [['F9', false], ['F9b', true]]) await section(id, async () => {
      const h0 = await hiddenInstances(), row = await chooseRow(), h1 = await hiddenInstances(), t0 = Date.now();
      say(`${TAG} ${id} row=${row ? row.disc : 'none'} count=${row ? row.n : 0} hidden_before_find=${h0.lost} hidden_with_row=${h1.lost}`);
      await page.evaluate(() => window.toggleTimeMachine());
      let ops = 0; while (Date.now() - t0 < 1500e3 && !dead) { ops = await page.evaluate(() => (window.tmGetState && window.tmGetState().active) ? window.tmOpsSnapshot().length : 0); if (ops) break; await sleep(2000); }
      if (!ops) { claim(id, 'INCONCLUSIVE', 'no timeline'); return; }
      await quiet(4000, 600e3);
      await page.evaluate(async () => { window.tmSetCursor(window.tmGetState().projectEnd); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }); await quiet(3000, 300e3);
      const atEnd = await hiddenInstances(), panel = await visibleFind();
      if (clearWhileOpen) await clearFind();
      await page.evaluate(() => window.toggleTimeMachine()); await quiet(3000, 300e3);
      const closed = await hiddenInstances();
      if (!clearWhileOpen) await clearFind();
      await turn();
      const h2 = await hiddenInstances();
      claim(id, J.F9({ instances: h0.n, hiddenByRow: h1.lost - h0.lost, before: h0.lost, after: h2.lost }), `order=${clearWhileOpen ? 'clear_Find_then_close_Time_Machine' : 'close_Time_Machine_then_clear_Find'} instances=${h2.n} hidden_before_find=${h0.lost} with_row=${h1.lost} at_last_step=${atEnd.lost} find_panel_open_in_time_machine=${panel} after_time_machine_closed=${closed.lost} at_the_end=${h2.lost}`);
    });

    // (F9c) a discipline filter left on across the Time Machine: still hidden after it closes, all back when the filter is cleared
    await section('F9c', async () => {
      const h0 = await hiddenInstances(), d = await one('SELECT discipline FROM elements_meta GROUP BY 1 ORDER BY COUNT(*) LIMIT 1');
      await page.evaluate(v => window.APP.filterDiscs([v]), d); await quiet(2000, 120e3); const h1 = await hiddenInstances(), t0 = Date.now();
      await page.evaluate(() => window.toggleTimeMachine()); let ops = 0; while (Date.now() - t0 < 900e3 && !dead && !ops) { ops = await page.evaluate(() => (window.tmGetState && window.tmGetState().active) ? window.tmOpsSnapshot().length : 0); await sleep(1000); }
      await quiet(3000, 300e3); await page.evaluate(() => window.toggleTimeMachine()); await quiet(3000, 300e3); const h2 = await hiddenInstances();
      await page.evaluate(() => window.APP.filterDiscs([])); await turn(); const h3 = await hiddenInstances();
      claim('F9c', !ops || h1.lost === h0.lost ? 'INCONCLUSIVE' : (h2.lost === h1.lost && h3.lost === h0.lost ? 'PASS' : 'FAIL'), `disc=${d} hidden_before=${h0.lost} filtered=${h1.lost} after_time_machine_closed=${h2.lost} filter_cleared=${h3.lost}`);
    });

    // ── F10 CLASH MATRIX, down to one pair ──
    await section('F10', async () => {
      const L0 = lines.length; await page.evaluate(() => window._shortcuts['c']());
      const shown = await waitLine(L0, /§CLASH_MATRIX shown/, 300e3); await waitLine(L0, /§CLASH_MATRIX_COUNT /, 900e3); await quiet(8000, 1200e3);
      const pairs = [...new Map(lines.slice(L0).map(l => /§CLASH_MATRIX_COUNT (\S+) = (\d+)/.exec(l)).filter(Boolean).map(m => [m[1], +m[2]]))], hit = pairs.filter(x => x[1] > 0).sort((a, b) => a[1] - b[1]);
      say(`${TAG} F10 matrix discs=${(/discs=(\S+)/.exec(shown || '') || [])[1]} counts=${pairs.map(x => x.join(':')).join(' ')}`);
      const r = { pairs: pairs.length, withClashes: hit.length, rows: 0, detail: false, moved: 0, meshTrue: 0 };
      let opened = null; const tried = [];
      for (const p of hit) { if (r.meshTrue || tried.length >= 8 || dead) break; const L1 = lines.length, cam = () => page.evaluate(() => window.APP.camera.position.toArray());
        await page.evaluate(k => document.querySelector(`[data-pair="${k}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), p[0]); const np = await waitLine(L1, /§CLASH_NARROWPHASE pair=/, 300e3); await quiet(2000, 300e3);
        const mt = num(np, /meshTrue=(\d+)/); tried.push(p[0] + ':' + p[1] + '/' + mt); if (!mt && r.rows) continue;
        r.rows = await page.evaluate(() => document.querySelectorAll('#clash-list-body [data-clash-idx]').length); const c0 = await cam(); opened = p; r.meshTrue = mt || 0;
        if (r.rows) { await page.click('#clash-list-body [data-clash-idx]', { timeout: 1200e3 }); r.detail = !!await waitLine(L1, /§CLASH_DETAIL /, 600e3); await quiet(4000, 300e3); const c1 = await cam(); r.moved = Math.hypot(...c1.map((v, i) => v - c0[i])); } }
      say(`${TAG} F10 tried pair:boxes_overlap/shapes_clash ${tried.join(' ')}`);
      claim('F10', J.F10(r), `pairs_counted=${r.pairs} pairs_with_clashes=${r.withClashes} opened=${opened ? opened.join(':') : 'none'} shapes_clash=${r.meshTrue} rows_listed=${r.rows} detail=${r.detail} camera_moved_m=${r.moved.toFixed(1)}`);
      await page.evaluate(() => { if (window.APP._dismissClashes) window.APP._dismissClashes(); if (window.APP._clashMatrixDiv) window._shortcuts['c'](); }); await quiet(3000, 300e3);
    });

    // ── F2 tail: the Phase axis ──
    if (axes.indexOf('phase') >= 0) await section('F2-phase', async () => {
      await openFind(); await quiet(2000, 60e3); let a = null; for (let i = 0; i < axes.length && (!a || a.axis !== 'phase'); i++) a = await nextAxis();
      say(`${TAG} F2 axis=${a.axis} switch_ms=${Math.round(a.ms)} rows=${a.rows.all} top_rows=${a.rows.top}`);
    });
  } catch (e) { say(`${TAG} ERROR ${String(e && e.message || e).split('\n')[0].slice(0, 300)} dead=${dead} peak_renderer_mb=${peak}`); claim('RUN', dead ? 'FAIL' : 'INCONCLUSIVE', dead ? 'the tab died' : 'harness error'); }
  finally {
    clearInterval(timer); try { await browser.close(); } catch (e) { } server.close(); if (vault) vault.kill();
    // red controls: each judge must refuse a population it has to refuse, on the same code as the claims
    const red = [['M1 one undeclared', J.M1({ merges: 1, created: 1, absent: [], undeclared: ['ifc_spaces'], failed: [] }), 'FAIL'], ['F3 no rooms', J.F3({ fileRooms: 0, kept: 0, boxed: 0, real: 0 }), 'INCONCLUSIVE'], ['F3 rooms lost', J.F3({ fileRooms: 5, kept: 0, boxed: 0, real: 0 }), 'FAIL'],
      ['F4 no rooms', J.F4({ fileRooms: 0, asked: false, found: false, metres: 0, doors: 0 }), 'INCONCLUSIVE'], ['F7 one fall', J.F7({ scheduled: 3, hidden: 0, drawn: [1, 3, 2, 3], placed: [1, 2, 2, 3], missingAtEnd: 0 }), 'FAIL'], ['F7 one not shown at end', J.F7({ scheduled: 3, hidden: 0, drawn: [1, 2], placed: [1, 3], missingAtEnd: 0 }), 'FAIL'],
      ['F7 more missing than hidden by design', J.F7({ scheduled: 4, hidden: 1, drawn: [1, 2], placed: [1, 4], missingAtEnd: 0 }), 'FAIL'], ['F7 nothing scheduled', J.F7({ scheduled: 0, hidden: 0, drawn: [], placed: [], missingAtEnd: 0 }), 'VACUOUS'],
      ['F4b one pair off', J.F4b({ pairs: [{ reported: 2, drawn: 2 }, { reported: 0.05, drawn: 17.24 }] }), 'FAIL'], ['F4b one pair only', J.F4b({ pairs: [{ reported: 2, drawn: 2 }] }), 'INCONCLUSIVE'],
      ['F8 one more hidden', J.F8({ instances: 9, rowsChosen: 1, before: 0, after: 1 }), 'FAIL'], ['F8 no row chosen', J.F8({ instances: 9, rowsChosen: 0, before: 0, after: 0 }), 'INCONCLUSIVE'],
      ['F10 list stays empty', J.F10({ pairs: 3, withClashes: 1, rows: 0, detail: false, moved: 0 }), 'FAIL'], ['F10 boxes only', J.F10({ pairs: 3, withClashes: 1, rows: 4, detail: true, moved: 9, meshTrue: 0 }), 'FAIL'], ['F10 no clash anywhere', J.F10({ pairs: 3, withClashes: 0 }), 'VACUOUS'], ['F11 a push happened', J.F11([{ button: true, cost: true, pushed: true }]), 'FAIL'], ['F11 no row', J.F11([]), 'INCONCLUSIVE'],
      ['F1r a silent bar', J.F1r([{ secs: 9, steps: 1 }]), 'FAIL'], ['F1r no .rvt', J.F1r([]), 'INCONCLUSIVE'], ['F9 one stays hidden', J.F9({ instances: 9, hiddenByRow: 3, before: 0, after: 1 }), 'FAIL'], ['F9 row hid nothing', J.F9({ instances: 9, hiddenByRow: 0, before: 0, after: 0 }), 'INCONCLUSIVE']];
    red.forEach(([n, got, want]) => say(`${TAG} red_control "${n}" judged=${got} want=${want} ${got === want ? 'ok' : 'BROKEN'}`));
    const res = Witness('RVT_FILM_READY').population(() => claims)
      .schema({ type: 'object', required: ['claim', 'verdict', 'value'], properties: { verdict: { enum: ['PASS', 'FAIL', 'INCONCLUSIVE', 'VACUOUS'] }, value: { type: 'string', minLength: 1 } } })
      .invariant('no claim is FAIL', rs => rs.every(r => r.verdict !== 'FAIL'))
      .invariant('the judges refuse what they must refuse', () => red.every(([, got, want]) => got === want))
      .redControl(rs => { if (rs.length) rs[0].verdict = 'FAIL'; return rs; })
      .run(say);
    const inputs = [...new Set(lines.filter(l => /§FEATURE_INPUT /.test(l)))]; inputs.forEach(l => say(`${TAG} feature_input ${l.slice(l.indexOf('feature='))}`)); say(`${TAG} feature_input_lines=${inputs.length}`);
    const n = v => claims.filter(c => c.verdict === v).length;
    say(`${TAG}_VERDICT ${n('FAIL') || res.fail ? 'FAIL' : n('INCONCLUSIVE') || n('VACUOUS') ? 'PASS_WITH_INCONCLUSIVE' : 'PASS'} pass=${n('PASS')} fail=${n('FAIL')} inconclusive=${n('INCONCLUSIVE')} vacuous=${n('VACUOUS')} models=${MODELS.length} headless=${GPU ? 'graphics_card' : 'software_GL'}`);
    if (n('FAIL') || res.fail) process.exitCode = 1;
  }
})();
