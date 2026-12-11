#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-RESTREAM-CLEAN (bim-compiler prompts/BROWSER_SCALE_GROWTH.md, finding 2026-12-11)
// ISSUE it proves or disproves: "a Time-Machine-style re-stream (clearStreamed + streamBuilding) leaves the previous load's
// per-mesh registries behind" — A._batchMeta, A.guidMap, A._batchStoreyMap, A._batchDiscMap were never reset, so each re-stream
// added a full second set (Clinic: guidMap=32082 for 16,041 elements) and the storey/disc maps' {mesh, slotId} entries kept every
// REMOVED BatchedMesh — and its vertex buffers — reachable (Hospital heap 1,653 → 3,274 MB across one re-stream).
// Measured on Clinic: counts + GC-settled heap after the first load, then after TWO re-streams.
//   WRONG        any registry count after 2 re-streams != after load; any entry pointing at a mesh no longer in the scene;
//                GC-settled heap after 2 re-streams > 110 % of after load.
//   INCONCLUSIVE a load did not finish, or 0 batched slots (nothing to judge).
// USE: PORT=8611 BLD=Clinic node viewer/tests/witness_restream_clean.js --run LOGFILE  |  --log LOGFILE
// Read the log after every run. Exit: 0 PASS · 1 WRONG · 2 INCONCLUSIVE.
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const argv = process.argv.slice(2);
const runAt = argv.indexOf('--run'), logAt = argv.indexOf('--log');
const KEYS = ['batchRows', 'guidKeys', 'storeyRefs', 'discRefs', 'instRows'];

function judge(logFile) {
  const L = fs.readFileSync(logFile, 'utf8').split('\n');
  const rows = L.filter(l => l.startsWith('§W_RESTREAM_CLEAN_STATE ')).map(l => {
    const o = {}; l.replace(/(\w+)=(-?[0-9.]+)/g, (_, k, v) => { o[k] = Number(v); }); o.line = l; return o; });
  rows.forEach(r => console.log(r.line));
  L.filter(l => /§PAGEERROR/.test(l)).slice(0, 3).forEach(l => console.log('  ' + l.slice(0, 200)));
  if (rows.length < 2) { console.log('§W_RESTREAM_CLEAN_VERDICT INCONCLUSIVE — a load did not finish'); return 2; }
  const a = rows[0], z = rows[rows.length - 1];
  if (!a.batchRows) { console.log('§W_RESTREAM_CLEAN_VERDICT INCONCLUSIVE — 0 batched slots'); return 2; }
  const bad = [];
  KEYS.forEach(k => { if (z[k] !== a[k]) bad.push(`${k} ${a[k]}->${z[k]}`); });
  if (z.deadRefs !== 0) bad.push('deadRefs=' + z.deadRefs);
  if (z.heapMB > a.heapMB * 1.10) bad.push(`heap ${a.heapMB}->${z.heapMB} MB (>110 %)`);
  if (L.some(l => /§PAGEERROR/.test(l))) bad.push('pageerror');
  console.log(`§W_RESTREAM_CLEAN_VERDICT ${bad.length ? 'WRONG' : 'PASS'} restreams=${rows.length - 1} heapLoad=${a.heapMB} heapAfter=${z.heapMB}` +
    (bad.length ? ' failed=' + bad.join(' | ') : ''));
  return bad.length ? 1 : 0;
}

async function run(logFile) {
  const puppeteer = require('/home/red1/bim-compiler/node_modules/puppeteer');
  const PORT = process.env.PORT || 8611, BLD = process.env.BLD || 'Clinic';
  const url = `http://localhost:${PORT}/viewer/viewer.html?db=/buildings/${BLD}_extracted.db`;
  const out = fs.createWriteStream(logFile), log = (s) => out.write(s + '\n');
  const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 2400000, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'wrs-')),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage();
    await p.setViewport({ width: 900, height: 500 });
    p.on('console', m => log(m.text()));
    p.on('pageerror', e => log('§PAGEERROR ' + (e && e.message || e)));
    await p.evaluateOnNewDocument(() => {   // §PROBE_RENDER_SKIP (§R12)
      const iv = setInterval(() => { const A = window.APP; if (!A || !A.renderer || A.renderer.__s) return;
        const r = A.renderer.render.bind(A.renderer); A.renderer.__s = 1; A.renderer.render = function () { if (A.streaming) return; return r.apply(null, arguments); }; clearInterval(iv); }, 50);
    });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
    const settled = async () => {
      await p.waitForFunction(() => window.APP && window.APP.activeBuilding && window.APP.buildingsRendered &&
        window.APP.buildingsRendered.has(window.APP.activeBuilding) && !window.APP.streaming, { timeout: 1500000, polling: 1000 });
      await p.waitForFunction(() => !window.APP._bvhRunning && !(window.APP._bvhPending || []).length, { timeout: 900000, polling: 1000 }).catch(() => {});
      await new Promise(r => setTimeout(r, 4000));
    };
    const cdp = await p.target().createCDPSession();
    const state = async (tag) => {
      await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
      const s = await p.evaluate(() => {
        const A = window.APP, live = new Set(); A.scene.traverse(o => { if (o.isMesh) live.add(o); });
        let batchRows = 0, instRows = 0, storeyRefs = 0, discRefs = 0, dead = 0;
        for (const k in (A._batchMeta || {})) batchRows += A._batchMeta[k].length;
        for (const k in (A._instanceMeta || {})) instRows += A._instanceMeta[k].length;
        for (const k in (A._batchStoreyMap || {})) for (const e of A._batchStoreyMap[k]) { storeyRefs++; if (!live.has(e.mesh)) dead++; }
        for (const k in (A._batchDiscMap || {})) for (const e of A._batchDiscMap[k]) { discRefs++; if (!live.has(e.mesh)) dead++; }
        const ids = new Set(); live.forEach(o => ids.add(o.id));
        for (const k in (A._batchMeta || {})) if (!ids.has(+k)) dead++;
        return { batchRows, instRows, storeyRefs, discRefs, guidKeys: Object.keys(A.guidMap || {}).length, deadRefs: dead,
          streamed: A.streamedCount, heapMB: (performance.memory.usedJSHeapSize / 1048576).toFixed(1) };
      });
      log(`§W_RESTREAM_CLEAN_STATE tag=${tag} ` + Object.keys(s).map(k => k + '=' + s[k]).join(' '));
    };
    await settled(); await state('load');
    for (let i = 1; i <= 2; i++) {
      await p.evaluate(() => { const A = window.APP, bld = A.activeBuilding; A.clearStreamed(); A.streamBuilding(bld); });
      await settled(); await state('restream' + i);
    }
  } finally { await b.close(); await new Promise(r => out.end(r)); }
}

(async () => {
  if (runAt >= 0) { const f = path.resolve(argv[runAt + 1]); await run(f); process.exit(judge(f)); }
  if (logAt >= 0) process.exit(judge(path.resolve(argv[logAt + 1])));
  console.log('usage: --run LOGFILE | --log LOGFILE'); process.exit(1);
})().catch(e => { console.error('§W_RESTREAM_CLEAN_HARNESS_FAIL ' + (e && e.stack || e)); process.exit(2); });
