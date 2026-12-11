#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-GEO-DROP (bim-compiler prompts/BROWSER_SCALE_GROWTH.md WI-4 drop-after-stream, §GEO_DB)
// ISSUE it proves or disproves: "the whole geometry DB stays in the heap after load" (Hospital 228.6 MB, measured by a probe)
// — AND that closing it changes no answer. Two cold isolated loads of the same build: KEEP ?geoKeep=1 · DROP default.
// In DROP the DB is closed again (A._geoDbDrop) BEFORE every exercise, so each reader is tested from the closed state:
//   picks (200 fixed rays) · geoFor copies out of the batch vs the slot view (exact) · door real XY via A.loadNavigate ·
//   section cut (SectionCut.sectionCut after ensureLibDb) · the save export (A._exportBuildingDb after ensureLibDb) ·
//   a TM-style re-stream (clearStreamed + streamBuilding) and the drop again after it.
//   WRONG        heap drop < 85 % of KEEP's geo page image; any KEEP/DROP difference; a re-open from the network on a cached
//                building; §DOOR_XY_WHILE_DROPPED; pageerror; DROP never logged §GEO_DB_DROP with bytes.
//   INCONCLUSIVE a load did not finish; KEEP not a split pair (nothing to drop); 0 rays hit.
// USE: PORT=8611 BLD=Hospital node viewer/tests/witness_geo_drop.js --run LOGFILE   |   --log LOGFILE
// Read the log after every run. Exit: 0 PASS · 1 WRONG · 2 INCONCLUSIVE.
'use strict';
const fs = require('fs');
const path = require('path');
const argv = process.argv.slice(2);
const runAt = argv.indexOf('--run'), logAt = argv.indexOf('--log');
const num = (l, k) => { const m = l.match(new RegExp('\\b' + k + '=(-?[0-9.]+)')); return m ? Number(m[1]) : null; };
const str = (l, k) => (l.match(new RegExp('\\b' + k + '=(\\S+)')) || [])[1];

function judge(logFile) {
  const L = fs.readFileSync(logFile, 'utf8').split('\n');
  const lk = L.find(l => l.startsWith('§W_GEO_DROP_LOAD mode=KEEP')) || '', ld = L.find(l => l.startsWith('§W_GEO_DROP_LOAD mode=DROP')) || '';
  [lk, ld].forEach(l => console.log(l ? l.slice(0, 700) : '(missing load line)'));
  const drops = L.filter(l => l.startsWith('§GEO_DB_DROP reason=') && !/SKIPPED/.test(l));
  const reopens = L.filter(l => l.startsWith('§GEO_DB_REOPEN '));
  const errs = L.filter(l => /§PAGEERROR|§DOOR_XY_WHILE_DROPPED|§GEO_DB_REOPEN_FAIL|§GEO_DB_DROP_ERR|§MC_REFETCH_MISS/.test(l));
  drops.concat(reopens).forEach(l => console.log('  ' + l.slice(0, 220)));
  errs.slice(0, 5).forEach(l => console.log('  ERR ' + l.slice(0, 200)));
  if (!lk || !ld) { console.log('§W_GEO_DROP_VERDICT INCONCLUSIVE — a load did not finish'); return 2; }
  if (!num(lk, 'geoMB')) { console.log('§W_GEO_DROP_VERDICT INCONCLUSIVE — KEEP has no separate geometry DB (monolith), nothing to drop'); return 2; }
  if (!drops.length && L.some(l => /§GEO_DB_DROP reason=\S+ SKIPPED not-cached/.test(l))) {
    console.log('§W_GEO_DROP_VERDICT INCONCLUSIVE — the geometry DB could not be cached (§CACHE_WRITE_UNFIXABLE), so the drop is ' +
      'correctly skipped: a re-open would download it again. Nothing was dropped, nothing judged.'); return 2; }
  if (!num(lk, 'rayHits')) { console.log('§W_GEO_DROP_VERDICT INCONCLUSIVE — 0 rays hit'); return 2; }
  const bad = [], drop = num(lk, 'heapMB') - num(ld, 'heapMB'), target = num(lk, 'geoMB');
  if (!(drop >= 0.85 * target)) bad.push(`heapDrop=${drop.toFixed(1)} < 85% of geo ${target}`);
  for (const k of ['pickHash', 'doorHash', 'sectionHash', 'saveLen', 'streamed', 'reStreamed']) if (str(lk, k) !== str(ld, k)) bad.push(`${k} KEEP=${str(lk, k)} DROP=${str(ld, k)}`);
  if (num(ld, 'copyMismatch') !== 0 || !num(ld, 'copies')) bad.push('batch copies mismatch=' + num(ld, 'copyMismatch') + ' of ' + num(ld, 'copies'));
  if (num(ld, 'droppedAtLoad') !== 1) bad.push('DROP was not closed after load');
  if (drops.length < 2) bad.push('§GEO_DB_DROP lines=' + drops.length);
  if (reopens.some(l => /source=network/.test(l))) bad.push('a re-open went to the network (building was cached)');
  if (reopens.length < 3) bad.push('re-opens=' + reopens.length + ' (want door/section/save)');
  if (errs.length) bad.push('errors=' + errs.length);
  console.log(`§W_GEO_DROP_VERDICT ${bad.length ? 'WRONG' : 'PASS'} heapKeep=${num(lk, 'heapMB')} heapDrop=${num(ld, 'heapMB')} freed=${drop.toFixed(1)} ` +
    `geo=${target} reopens=${reopens.length} copies=${num(ld, 'copies')}` + (bad.length ? ' failed=' + bad.join(' | ') : ''));
  return bad.length ? 1 : 0;
}

async function oneLoad(b, url, mode, log) {
  // A NORMAL persistent profile per load (fresh temp userDataDir, see run()), never an incognito-style context: those cap one
  // IndexedDB value at 133,169,152 B, so a 228.6 MB geometry DB is never cached there — a test artifact, not what users get
  // (2026-12-11: every default-profile run logged §CACHE_WRITE_OK for Hospital_geo.db, every isolated-context run refused it).
  const ctx = { close: async () => {} };
  const p = await b.newPage();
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
  log(`§W_GEO_DROP_RUN mode=${mode} url=${url}`);
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  const settled = async () => {
    await p.waitForFunction(() => window.APP && window.APP.activeBuilding && window.APP.buildingsRendered &&
      window.APP.buildingsRendered.has(window.APP.activeBuilding) && !window.APP.streaming, { timeout: 1500000, polling: 1000 });
    await p.waitForFunction(() => !window.APP._bvhRunning && !(window.APP._bvhPending || []).length, { timeout: 900000, polling: 1000 }).catch(() => {});
    await new Promise(r => setTimeout(r, 4000));   // the drop runs 2 s after the BVH chain
  };
  await settled();
  const cdp = await p.target().createCDPSession();
  await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
  const r = await p.evaluate(() => {
    const A = window.APP, led = A.memLedger('witness_gc'), geo = led.sqlite.find(x => x.name === 'geo');
    return { heapMB: (led.heapB / 1048576).toFixed(1), geoMB: geo ? (geo.bytes / 1048576).toFixed(1) : 0, droppedAtLoad: A._geoDbDropped ? 1 : 0, streamed: A.streamedCount };
  });
  const hashStr = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(16); };
  const redrop = () => p.evaluate(() => { const A = window.APP; if (!A._geoKeep && !A._geoDbDropped) A._geoDbDrop('witness'); });
  // picks
  const picks = await p.evaluate(() => {
    const A = window.APP, THREE = window.THREE, rc = new THREE.Raycaster(), box = new THREE.Box3(), targets = [];
    A.scene.traverse(o => { if ((o.isBatchedMesh || o.isInstancedMesh) && o.visible) { targets.push(o); const bb = new THREE.Box3().setFromObject(o); if (isFinite(bb.min.x)) box.union(bb); } });
    const guidOf = (h) => { const o = h.object;
      if (o.isBatchedMesh && A._batchMeta[o.id]) { const m = A._batchMeta[o.id].find(x => x.slotId === h.batchId); return m ? m.guid : 'b?'; }
      if (o.isInstancedMesh && A._instanceMeta[o.id]) { const m = A._instanceMeta[o.id].find(x => x.instanceIndex === h.instanceId) || A._instanceMeta[o.id][h.instanceId]; return m ? m.guid : 'i?'; }
      return 'o'; };
    const out = [], N = 10, sz = box.getSize(new THREE.Vector3()), mn = box.min;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const x = mn.x + sz.x * (i + 0.5) / N, z = mn.z + sz.z * (j + 0.5) / N, y = mn.y + sz.y * (j + 0.5) / N;
      rc.set(new THREE.Vector3(x, box.max.y + 10, z), new THREE.Vector3(0, -1, 0)); let h = rc.intersectObjects(targets, false)[0]; out.push(h ? guidOf(h) + '@' + h.distance.toFixed(3) : '-');
      rc.set(new THREE.Vector3(x, y, mn.z - 10), new THREE.Vector3(0, 0, 1)); h = rc.intersectObjects(targets, false)[0]; out.push(h ? guidOf(h) + '@' + h.distance.toFixed(3) : '-');
    }
    return { hits: out.filter(x => x !== '-').length, s: out.join('|') };
  });
  // geoFor copies out of the batch (DB closed in DROP): 400 batch-only slots vs their slot view
  const cp = await p.evaluate(() => {
    const A = window.APP, c = { copies: 0, mismatch: 0 };
    const triKey = (get, n, off) => { const a = []; for (let t = 0; t + 2 < n; t += 3) { const q = [get(t) - off, get(t + 1) - off, get(t + 2) - off]; const i = q.indexOf(Math.min(q[0], q[1], q[2])); a.push(q[i] + ',' + q[(i + 1) % 3] + ',' + q[(i + 2) % 3]); } return a.sort().join(';'); };
    A.scene.traverse(o => {
      if (c.copies >= 400 || !o.isBatchedMesh || !A._batchMeta[o.id]) return;
      for (const m of A._batchMeta[o.id]) {
        if (c.copies >= 400) break;
        const h = A.slotHash(o, m.slotId), v = A.slotView(o, m.slotId); if (!h || !v || A.meshCache[h]) continue;
        const g = A.geoFor(h); c.copies++;
        if (!g) { c.mismatch++; continue; }
        const sp = g.attributes.position.array, bp = v.position.array; let ok = g.attributes.position.count === v.vertexCount;
        for (let i = 0; ok && i < sp.length; i++) if (bp[v.vertexStart * 3 + i] !== sp[i]) ok = false;
        if (ok && v.index) ok = triKey(i => v.index.getX(v.indexStart + i), v.indexCount, v.vertexStart) === triKey(i => g.index.getX(i), g.index.count, 0);
        if (!ok) c.mismatch++;
      }
    });
    return c;
  });
  // door real XY through the shipped door (loadNavigate), from the closed state
  await redrop();
  const door = await p.evaluate(async () => { const A = window.APP; await A.loadNavigate(); const v = A.doorRealXY(); return JSON.stringify(v && typeof v === 'object' ? Object.keys(v).sort().map(k => [k, v[k]]) : v); });
  // section cut, from the closed state
  await redrop();
  const sec = await p.evaluate(async () => {
    const A = window.APP; const geo = await A.ensureLibDb('witness_section');
    if (!window.SectionCut) return 'no-SectionCut';
    const zs = A.db.exec('SELECT MIN(center_z), MAX(center_z) FROM element_transforms')[0].values[0], z = (zs[0] + zs[1]) / 2;
    const res = window.SectionCut.sectionCut(A.db, A.libDb, z, null, { rules: {} });
    return JSON.stringify(res, (k, v) => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v).length + ':' + (Array.isArray(res) ? res.length : Object.keys(res || {}).length);
  });
  // save export, from the closed state
  await redrop();
  const save = await p.evaluate(async () => { const A = window.APP; await A.ensureLibDb('witness_save'); const b = A._exportBuildingDb(); return b ? b.byteLength : 0; });
  // TM-style re-stream FROM THE CLOSED STATE (scope fix 2026-12-11: the first version re-streamed after the save had re-opened
  // the DB, so it never saw that a re-stream after a drop queued its elements and drew none), then the drop again after it
  await redrop();
  await p.evaluate(() => { const A = window.APP, bld = A.activeBuilding; window.__reBld = bld; A.clearStreamed(); A.streamBuilding(bld); });
  await settled();
  const re = await p.evaluate(() => ({ n: window.APP.streamedCount, dropped: window.APP._geoDbDropped ? 1 : 0 }));
  log(`§W_GEO_DROP_LOAD mode=${mode} heapMB=${r.heapMB} geoMB=${r.geoMB} droppedAtLoad=${r.droppedAtLoad} streamed=${r.streamed} rayHits=${picks.hits} ` +
    `pickHash=${hashStr(picks.s)} copies=${cp.copies} copyMismatch=${cp.mismatch} doorHash=${hashStr(door)} doorLen=${door.length} sectionHash=${hashStr(sec)} sec=${sec} ` +
    `saveLen=${save} reStreamed=${re.n} droppedAfterReStream=${re.dropped}`);
  await p.close(); await ctx.close();
}

async function run(logFile) {
  const puppeteer = require('/home/red1/bim-compiler/node_modules/puppeteer');
  const PORT = process.env.PORT || 8611, BLD = process.env.BLD || 'Hospital';
  const base = `http://localhost:${PORT}/viewer/viewer.html?db=/buildings/${BLD}_extracted.db`;
  const out = fs.createWriteStream(logFile);
  const log = (s) => out.write(s + '\n');
  const os = require('os');
  const launch = () => puppeteer.launch({ headless: 'new', protocolTimeout: 2400000, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'wgeo-')),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    for (const [suffix, mode] of [['&geoKeep=1', 'KEEP'], ['', 'DROP']]) { const b = await launch(); try { await oneLoad(b, base + suffix, mode, log); } finally { await b.close(); } }
  } finally { await new Promise(r => out.end(r)); }
}

(async () => {
  if (runAt >= 0) { const f = path.resolve(argv[runAt + 1]); await run(f); process.exit(judge(f)); }
  if (logAt >= 0) process.exit(judge(path.resolve(argv[logAt + 1])));
  console.log('usage: --run LOGFILE | --log LOGFILE'); process.exit(1);
})().catch(e => { console.error('§W_GEO_DROP_HARNESS_FAIL ' + (e && e.stack || e)); process.exit(2); });
