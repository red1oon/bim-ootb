#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-MC-FREE (bim-compiler prompts/BROWSER_SCALE_GROWTH.md WI-1 part P2, §MC_RELEASE)
// ISSUE it proves or disproves: "source geometry is duplicated beside its BatchedMesh copy" (Hospital: 349.5 MB + 50.5 MB BVH,
// WI-0 ledger) — AND that dropping it changes nothing a user can do. Two cold loads of the SAME build in one harness:
//   KEEP  ?mcKeep=1   (old behaviour)        FREE  default (§MC_RELEASE at stream end)
// Each load, GC-settled: §MEM_LEDGER; a fixed grid of 200 pick rays (top-down + horizontal) mapped to guid + distance (mm);
// every batched slot: a fresh decode of its hash == the batch (vertices exact, triangle set equal); then a Time-Machine-style
// re-stream (clearStreamed + streamBuilding, the call tm_lifecycle_api.js makes) and the same slot check + element count again.
//   WRONG        FREE: cacheOnly != 0, or heap drop < 85 % of KEEP's (cacheOnlyMB + bvh.cache); pick results differ; any slot
//                mismatch / decode null / §MC_REFETCH_MISS / pageerror; re-stream element count differs; release not logged.
//   VACUOUS      KEEP already had cacheOnly=0 (nothing to free).   INCONCLUSIVE  a load did not finish, or 0 rays hit.
// USE: PORT=8611 BLD=Hospital node viewer/tests/witness_mc_free.js --run LOGFILE   |   --log LOGFILE (judge only)
// Read the log after every run. Exit: 0 PASS · 1 WRONG · 2 INCONCLUSIVE/VACUOUS.
'use strict';
const fs = require('fs');
const path = require('path');
const argv = process.argv.slice(2);
const runAt = argv.indexOf('--run'), logAt = argv.indexOf('--log');

function num(line, k) { const m = line.match(new RegExp('\\b' + k + '=(-?[0-9.]+)')); return m ? Number(m[1]) : null; }

function judge(logFile) {
  const L = fs.readFileSync(logFile, 'utf8').split('\n');
  const get = (tag) => L.find(l => l.startsWith(tag)) || '';
  const lk = get('§W_MC_FREE_LOAD mode=KEEP'), lf = get('§W_MC_FREE_LOAD mode=FREE');
  [lk, lf].forEach(l => console.log(l ? l.slice(0, 600) : '(missing load line)'));
  const errs = L.filter(l => /§PAGEERROR|§MC_REFETCH_MISS|§MC_RELEASE_ERR/.test(l));
  errs.slice(0, 5).forEach(l => console.log('  ' + l.slice(0, 200)));
  const rel = L.filter(l => l.startsWith('§MC_RELEASE reason=') && !/SKIPPED/.test(l));
  rel.forEach(l => console.log('  ' + l));
  if (!lk || !lf) { console.log('§W_MC_FREE_VERDICT INCONCLUSIVE — a load did not finish'); return 2; }
  const k = (l, key) => num(l, key);
  if (k(lk, 'cacheOnly') === 0) { console.log('§W_MC_FREE_VERDICT VACUOUS — KEEP had cacheOnly=0, nothing to free'); return 2; }
  if (!k(lk, 'rayHits') || !k(lf, 'rayHits')) { console.log('§W_MC_FREE_VERDICT INCONCLUSIVE — 0 pick rays hit'); return 2; }
  const target = k(lk, 'cacheOnlyMB') + k(lk, 'bvhCacheMB'), drop = k(lk, 'heapMB') - k(lf, 'heapMB');
  const bad = [];
  if (k(lf, 'cacheOnly') !== 0) bad.push('FREE.cacheOnly=' + k(lf, 'cacheOnly'));
  if (!(drop >= 0.85 * target)) bad.push(`heapDrop=${drop.toFixed(1)}MB < 85% of ${target.toFixed(1)}MB`);
  if ((lk.match(/pickHash=(\S+)/) || [])[1] !== (lf.match(/pickHash=(\S+)/) || [])[1]) bad.push('pick results differ');
  for (const [nm, l] of [['KEEP', lk], ['FREE', lf]]) {
    for (const key of ['slotMismatch', 'decodeNull', 'reSlotMismatch', 'reDecodeNull']) if (k(l, key) !== 0) bad.push(nm + '.' + key + '=' + k(l, key));
    if (k(l, 'reStreamed') !== k(l, 'streamed')) bad.push(nm + ' re-stream count ' + k(l, 'reStreamed') + ' != ' + k(l, 'streamed'));
    if (!k(l, 'slots')) bad.push(nm + '.slots=0');
  }
  if (k(lk, 'streamed') !== k(lf, 'streamed')) bad.push('element count differs KEEP/FREE');
  if (rel.length < 2) bad.push('§MC_RELEASE lines=' + rel.length + ' (want load + re-stream)');
  if (errs.length) bad.push('errors=' + errs.length);
  console.log(`§W_MC_FREE_VERDICT ${bad.length ? 'WRONG' : 'PASS'} heapKeep=${k(lk, 'heapMB')} heapFree=${k(lf, 'heapMB')} drop=${drop.toFixed(1)} ` +
    `target=${target.toFixed(1)} rays=${k(lf, 'rayHits')} slots=${k(lf, 'slots')} reStreamed=${k(lf, 'reStreamed')}` + (bad.length ? ' failed=' + bad.join(' | ') : ''));
  return bad.length ? 1 : 0;
}

async function oneLoad(b, url, mode, log) {
  // own isolated context per load: no shared IndexedDB / service-worker cache, both loads cold
  const ctx = b.createBrowserContext ? await b.createBrowserContext() : await b.createIncognitoBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 900, height: 500 });
  p.on('console', m => log(m.text()));
  p.on('pageerror', e => log('§PAGEERROR ' + (e && e.message || e)));
  await p.evaluateOnNewDocument(() => {   // §PROBE_RENDER_SKIP (§R12)
    const iv = setInterval(() => {
      const A = window.APP; if (!A || !A.renderer || A.renderer.__skip) return;
      const real = A.renderer.render.bind(A.renderer); A.renderer.__skip = true;
      A.renderer.render = function () { if (A.streaming) return; return real.apply(null, arguments); };
      clearInterval(iv);
    }, 50);
  });
  log(`§W_MC_FREE_RUN mode=${mode} url=${url}`);
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const done = () => p.waitForFunction(() => window.APP && window.APP.activeBuilding && window.APP.buildingsRendered &&
    window.APP.buildingsRendered.has(window.APP.activeBuilding) && !window.APP.streaming, { timeout: 1500000, polling: 1000 });
  const bvh = () => p.waitForFunction(() => !window.APP._bvhRunning && !(window.APP._bvhPending || []).length, { timeout: 900000, polling: 1000 }).catch(() => {});
  await done(); await bvh();
  const cdp = await p.target().createCDPSession();
  const gc = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); };
  const slotCheck = () => p.evaluate(() => {
    const A = window.APP, c = { slots: 0, mismatch: 0, decodeNull: 0 }, fresh = new Map();
    const triKey = (get, n, off) => { const a = []; for (let t = 0; t + 2 < n; t += 3) { const q = [get(t) - off, get(t + 1) - off, get(t + 2) - off]; const i = q.indexOf(Math.min(q[0], q[1], q[2])); a.push(q[i] + ',' + q[(i + 1) % 3] + ',' + q[(i + 2) % 3]); } return a.sort().join(';'); };
    A.scene.traverse(o => {
      if (!o.isBatchedMesh || !A._batchMeta || !A._batchMeta[o.id]) return;
      for (const m of A._batchMeta[o.id]) {
        const h = A.slotHash(o, m.slotId), v = A.slotView(o, m.slotId); if (!h || !v) continue;
        if (!fresh.has(h)) fresh.set(h, A._decodeHash(h));
        const d = fresh.get(h); c.slots++;
        if (!d) { c.decodeNull++; continue; }
        const sp = d.attributes.position.array, bp = v.position.array; let ok = v.vertexCount === d.attributes.position.count;
        for (let i = 0; ok && i < sp.length; i++) if (bp[v.vertexStart * 3 + i] !== sp[i]) ok = false;
        if (ok && d.index) ok = v.indexCount === d.index.count && triKey(i => v.index.getX(v.indexStart + i), v.indexCount, v.vertexStart) === triKey(i => d.index.getX(i), d.index.count, 0);
        if (!ok) c.mismatch++;
      }
    });
    fresh.forEach(d => d && d.dispose());
    return c;
  });
  await gc();
  const led = await p.evaluate(() => window.APP.memLedger('witness_gc'));
  const picks = await p.evaluate(() => {
    const A = window.APP, THREE = window.THREE, rc = new THREE.Raycaster(), box = new THREE.Box3();
    A.scene.traverse(o => { if (o.isMesh && o.geometry && !o.isBatchedMesh && !o.isInstancedMesh) return; if (o.isBatchedMesh || o.isInstancedMesh) { o.updateMatrixWorld(); const bb = new THREE.Box3().setFromObject(o); if (isFinite(bb.min.x)) box.union(bb); } });
    const targets = []; A.scene.traverse(o => { if ((o.isBatchedMesh || o.isInstancedMesh || o.isMesh) && o.visible && !(o.userData && o.userData.isBboxPlaceholder)) targets.push(o); });
    const guidOf = (h) => {
      const o = h.object;
      if (o.isBatchedMesh && h.batchId != null && A._batchMeta[o.id]) { const m = A._batchMeta[o.id].find(x => x.slotId === h.batchId); return m ? m.guid : 'b?'; }
      if (o.isInstancedMesh && h.instanceId != null && A._instanceMeta[o.id]) { const m = A._instanceMeta[o.id].find(x => x.instanceIndex === h.instanceId) || A._instanceMeta[o.id][h.instanceId]; return m ? m.guid : 'i?'; }
      return (o.userData && o.userData.guid) || 'o:' + o.type;
    };
    const out = []; const N = 10, sz = box.getSize(new THREE.Vector3()), mn = box.min;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = mn.x + sz.x * (i + 0.5) / N, z = mn.z + sz.z * (j + 0.5) / N;
      rc.set(new THREE.Vector3(x, box.max.y + 10, z), new THREE.Vector3(0, -1, 0));
      const h = rc.intersectObjects(targets, false)[0]; out.push(h ? guidOf(h) + '@' + h.distance.toFixed(3) : '-');
      const y = mn.y + sz.y * (j + 0.5) / N;
      rc.set(new THREE.Vector3(x, y, mn.z - 10), new THREE.Vector3(0, 0, 1));
      const h2 = rc.intersectObjects(targets, false)[0]; out.push(h2 ? guidOf(h2) + '@' + h2.distance.toFixed(3) : '-');
    }
    let hsh = 0; const s = out.join('|'); for (let i = 0; i < s.length; i++) hsh = (hsh * 31 + s.charCodeAt(i)) >>> 0;
    return { hits: out.filter(x => x !== '-').length, hash: hsh.toString(16), sample: out.slice(0, 4).join(' ') };
  });
  const sc = await slotCheck();
  const streamed = await p.evaluate(() => window.APP.streamedCount);
  // Time-Machine-style re-stream (tm_lifecycle_api.js §TM_UNMERGE): clearStreamed + streamBuilding
  await p.evaluate(() => { const A = window.APP, bld = A.activeBuilding; window.__reBld = bld; A.clearStreamed(); A.streamBuilding(bld); });
  await p.waitForFunction(() => window.APP.buildingsRendered && window.APP.buildingsRendered.has(window.__reBld) && !window.APP.streaming, { timeout: 1500000, polling: 1000 });
  await bvh();
  const sc2 = await slotCheck();
  const reStreamed = await p.evaluate(() => window.APP.streamedCount);
  const gf = await p.evaluate(() => window.APP._geoForReport ? window.APP._geoForReport('witness') : null);
  log(`§W_MC_FREE_LOAD mode=${mode} heapMB=${(led.heapB / 1048576).toFixed(1)} cacheOnly=${led.cache.only} cacheOnlyMB=${(led.cache.onlyB / 1048576).toFixed(1)} ` +
    `bvhCacheMB=${(led.bvh.cache / 1048576).toFixed(1)} streamed=${streamed} rayHits=${picks.hits} pickHash=${picks.hash} slots=${sc.slots} slotMismatch=${sc.mismatch} ` +
    `decodeNull=${sc.decodeNull} reStreamed=${reStreamed} reSlotMismatch=${sc2.mismatch} reDecodeNull=${sc2.decodeNull} reSlots=${sc2.slots} ` +
    `geoFor=${gf ? JSON.stringify(gf) : 'n/a'} pickSample=${picks.sample}`);
  await p.close(); await ctx.close();
}

async function run(logFile) {
  const puppeteer = require('/home/red1/bim-compiler/node_modules/puppeteer');
  const PORT = process.env.PORT || 8611, BLD = process.env.BLD || 'Hospital';
  const base = `http://localhost:${PORT}/viewer/viewer.html?db=/buildings/${BLD}_extracted.db`;
  const out = fs.createWriteStream(logFile);
  const log = (s) => out.write(s + '\n');
  const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 2400000,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    await oneLoad(b, base + '&mcKeep=1', 'KEEP', log);
    await oneLoad(b, base, 'FREE', log);
  } finally { await b.close(); await new Promise(r => out.end(r)); }
}

(async () => {
  if (runAt >= 0) { const f = path.resolve(argv[runAt + 1]); await run(f); process.exit(judge(f)); }
  if (logAt >= 0) process.exit(judge(path.resolve(argv[logAt + 1])));
  console.log('usage: --run LOGFILE | --log LOGFILE'); process.exit(1);
})().catch(e => { console.error('§W_MC_FREE_HARNESS_FAIL ' + (e && e.stack || e)); process.exit(2); });
