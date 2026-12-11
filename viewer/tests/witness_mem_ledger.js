#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-LEDGER (bim-compiler prompts/BROWSER_SCALE_GROWTH.md WI-0, §MEM_LEDGER SPEC 2026-12-11)
// ISSUE it proves or disproves: "heap numbers on this page disagree on what a vertex is" — the Hospital heap was split by
// owner only once, by a throwaway probe (§R12, 2026-09-01), and two documents quote 13.5 M vs 29.55 M "verts" for the same
// building with no named basis. The viewer now ships §MEM_LEDGER; this witness reads that shipped line (PRIMAL LAW 3) and judges:
//   WRONG        the owners the ledger names do not account for the heap within ±10 % (|residualPct| > 10), or a count is impossible
//                (bmUsedVerts > bmReservedVerts, cacheOnly > cacheEntries, a DB handle errored).
//   INCONCLUSIVE no ledger line, heap=n/a (non-Chromium), or zero scene geometries (nothing was judged — PRIMAL LAW 4).
//   PASS         otherwise; the four vertex bases are printed side by side so the 13.5 M / 29.55 M question is answered by the log.
// USE:   node viewer/tests/witness_mem_ledger.js --log FILE          judge a log already captured (run once, read forever)
//        PORT=8611 BLD=Hospital node viewer/tests/witness_mem_ledger.js --run LOGFILE
//              headless swiftshader (CPU, never the owner's GPU), loads ?db=/buildings/<BLD>_extracted.db from a static server
//              already serving this tree at PORT, writes every console line to LOGFILE, then judges it.
// Read the log after every run. Exit code: 0 PASS · 1 WRONG · 2 INCONCLUSIVE.
'use strict';
const fs = require('fs');
const path = require('path');
const { Witness } = require('../../witness_kit/contract.js');

const argv = process.argv.slice(2);
const runAt = argv.indexOf('--run'), logAt = argv.indexOf('--log');

function parseLedger(line) {
  const num = (k) => { const m = line.match(new RegExp('\\b' + k + '=(-?[0-9.]+|n/a)')); return m ? (m[1] === 'n/a' ? null : Number(m[1])) : undefined; };
  const sq = (line.match(/sqliteMB=[0-9.]+ \(([^)]*)\)/) || [])[1] || '';
  return {
    reason: (line.match(/reason=(\S+)/) || [])[1],
    heapMB: num('heapMB'), sceneMB: num('sceneMB'), sceneGeoms: num('sceneGeoms'),
    cacheEntries: num('cacheEntries'), cacheOnly: num('cacheOnly'), cacheOnlyMB: num('cacheOnlyMB'),
    bvhMB: num('bvhMB'), sqliteMB: num('sqliteMB'), sqliteErr: /!ERR/.test(sq), sqlite: sq,
    sumMB: num('sumMB'), residualMB: num('residualMB'), residualPct: num('residualPct'),
    bufVerts: num('bufVerts'), bmUsedVerts: num('bmUsedVerts'), bmReservedVerts: num('bmReservedVerts'),
    cacheVerts: num('cacheVerts'), drawnVerts: num('drawnVerts'), ms: num('ms'),
  };
}

function judge(logFile) {
  const text = fs.readFileSync(logFile, 'utf8');
  const lines = text.split('\n').filter(l => l.includes('§MEM_LEDGER reason='));
  const rows = lines.map(parseLedger);
  console.log(`§W_LEDGER_INPUT log=${logFile} ledgerLines=${rows.length}`);
  rows.forEach(r => console.log(`§W_LEDGER_ROW reason=${r.reason} heapMB=${r.heapMB} sumMB=${r.sumMB} residualPct=${r.residualPct} ` +
    `scene=${r.sceneMB} cacheOnly=${r.cacheOnlyMB} bvh=${r.bvhMB} sqlite=${r.sqliteMB} | bufVerts=${r.bufVerts} ` +
    `bmUsedVerts=${r.bmUsedVerts} bmReservedVerts=${r.bmReservedVerts} cacheVerts=${r.cacheVerts} drawnVerts=${r.drawnVerts}`));
  if (!rows.length) { console.log('§W_LEDGER_VERDICT INCONCLUSIVE — no §MEM_LEDGER line in the log'); return 2; }
  // The ±10 % accounting gate is judged on GC-settled lines (reason=witness_gc) when present: an uncollected heap holds
  // garbage that belongs to no owner. Lines without a collection are printed above as information.
  const live = rows.filter(r => r.heapMB != null && r.sceneGeoms > 0);
  const gcRows = live.filter(r => r.reason === 'witness_gc');
  const judged = gcRows.length ? gcRows : live;
  const drops = text.split('\n').filter(l => l.startsWith('§W_LEDGER_DROP_PROBE owner='));
  drops.forEach(l => console.log(l));
  console.log(`§W_LEDGER_BASIS judged=${gcRows.length ? 'gc-settled' : 'uncollected (no witness_gc line)'} rows=${judged.length}`);
  if (!judged.length) { console.log('§W_LEDGER_VERDICT INCONCLUSIVE — heap=n/a or sceneGeoms=0 on every line (nothing judged)'); return 2; }
  const res = Witness('W_LEDGER')
    .population(() => judged)
    .schema({ type: 'object', required: ['heapMB', 'sumMB', 'residualPct', 'bufVerts', 'cacheVerts', 'drawnVerts'],
      properties: { heapMB: { type: 'number', exclusiveMinimum: 0 }, sumMB: { type: 'number', minimum: 0 },
        residualPct: { type: 'number' }, bufVerts: { type: 'number', minimum: 0 } } })
    .invariant('ledger accounts for the heap within ±10 % (|residualPct| <= 10)', rs => rs.every(r => Math.abs(r.residualPct) <= 10))
    .invariant('batched used verts <= reserved verts', rs => rs.every(r => r.bmUsedVerts <= r.bmReservedVerts))
    .invariant('cacheOnly entries <= cache entries', rs => rs.every(r => r.cacheOnly <= r.cacheEntries))
    .invariant('every open SQLite handle answered PRAGMA page_count', rs => rs.every(r => !r.sqliteErr))
    .redControl(rs => rs.map(r => Object.assign(r, { residualPct: 40 })))   // a ledger missing 40 % of the heap must fail
    .run();
  const verdict = res.fail ? 'WRONG' : 'PASS';
  const last = judged[judged.length - 1];
  console.log(`§W_LEDGER_VERDICT ${verdict} lines=${judged.length} last.reason=${last.reason} heapMB=${last.heapMB} sumMB=${last.sumMB} ` +
    `residualPct=${last.residualPct} bases: bufVerts=${last.bufVerts} bmUsedVerts=${last.bmUsedVerts} bmReservedVerts=${last.bmReservedVerts} ` +
    `cacheVerts=${last.cacheVerts} drawnVerts=${last.drawnVerts}`);
  return res.fail ? 1 : 0;
}

async function run(logFile) {
  const puppeteer = require('/home/red1/bim-compiler/node_modules/puppeteer');
  const PORT = process.env.PORT || 8611, BLD = process.env.BLD || 'Hospital';
  const url = process.env.URL || `http://localhost:${PORT}/viewer/viewer.html?db=/buildings/${BLD}_extracted.db`;
  const out = fs.createWriteStream(logFile);
  const log = (s) => out.write(s + '\n');
  const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 1800000,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    const p = await b.newPage();
    await p.setViewport({ width: 900, height: 500 });
    p.on('console', m => log(m.text()));
    p.on('pageerror', e => log('§PAGEERROR ' + (e && e.message || e)));
    // §PROBE_RENDER_SKIP (§R12): swiftshader pays seconds per frame on Hospital and starves streamTick; no-op render
    // while streaming only. Memory is render-independent. Page-side, repo untouched.
    await p.evaluateOnNewDocument(() => {
      const iv = setInterval(() => {
        const A = window.APP; if (!A || !A.renderer || A.renderer.__ledgerSkip) return;
        const real = A.renderer.render.bind(A.renderer); A.renderer.__ledgerSkip = true;
        A.renderer.render = function () { if (A.streaming) return; return real.apply(null, arguments); };
        clearInterval(iv);
      }, 50);
    });
    log(`§W_LEDGER_RUN url=${url} t=${new Date().toISOString()}`);
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
    // §PROBE_WAIT_FIX (§R12): buildingsRendered.has(activeBuilding) is set exactly at stream end.
    await p.waitForFunction(() => window.APP && window.APP.activeBuilding && window.APP.buildingsRendered &&
      window.APP.buildingsRendered.has(window.APP.activeBuilding), { timeout: 1500000, polling: 1000 });
    log('§W_LEDGER_STREAM_DONE');
    // bvh_done fires when the deferred BVH chain ends; allow up to 10 min, then take a manual line as the fallback.
    const bvh = await p.waitForFunction(() => !window.APP._bvhRunning && !(window.APP._bvhPending || []).length,
      { timeout: 600000, polling: 1000 }).then(() => true, () => false);
    log(`§W_LEDGER_BVH_SETTLED ${bvh}`);
    await p.evaluate(() => window.APP.memLedger('witness_final'));
    // GC-settled reading: usedJSHeapSize without a collection still holds garbage, which is no owner's bytes.
    const cdp = await p.target().createCDPSession();
    const gc = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); };
    await gc();
    await p.evaluate(() => window.APP.memLedger('witness_gc'));
    // §W_LEDGER_DROP_PROBE — size the untyped JS owners the ledger cannot (Maps/objects/arrays of rows) by MEASUREMENT:
    // drop each large APP collection in this throwaway page, collect, read the heap delta. Shared references are
    // attributed to the first owner dropped (order printed). The page is discarded afterwards.
    const owners = await p.evaluate(() => {
      const A = window.APP, skip = { scene: 1, meshCache: 1, db: 1, libDb: 1, renderer: 1, camera: 1, controls: 1 };
      const out = [];
      for (const k of Object.keys(A)) {
        if (skip[k]) continue;
        const v = A[k]; let n = 0;
        try {
          if (Array.isArray(v)) n = v.length;
          else if (v instanceof Map || v instanceof Set) n = v.size;
          else if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) n = Object.keys(v).length;
        } catch (e) { n = 0; }
        if (n >= 5000) out.push([k, n]);
      }
      return out.sort((a, b) => b[1] - a[1]);
    });
    let prev = await p.evaluate(() => performance.memory.usedJSHeapSize);
    for (const [k, n] of owners) {
      await p.evaluate((key) => { window.APP[key] = null; }, k);
      await gc();
      const now = await p.evaluate(() => performance.memory.usedJSHeapSize);
      log(`§W_LEDGER_DROP_PROBE owner=APP.${k} entries=${n} freedMB=${((prev - now) / 1048576).toFixed(1)}`);
      prev = now;
    }
    log(`§W_LEDGER_DROP_PROBE_DONE owners=${owners.length} heapAfterMB=${(prev / 1048576).toFixed(1)}`);
  } finally { await b.close(); await new Promise(r => out.end(r)); }
}

(async () => {
  if (runAt >= 0) { const f = path.resolve(argv[runAt + 1]); await run(f); process.exit(judge(f)); }
  if (logAt >= 0) process.exit(judge(path.resolve(argv[logAt + 1])));
  console.log('usage: --log FILE | --run LOGFILE'); process.exit(1);
})().catch(e => { console.error('§W_LEDGER_HARNESS_FAIL ' + (e && e.stack || e)); process.exit(2); });
