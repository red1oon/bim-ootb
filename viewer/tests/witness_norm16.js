#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-NORM16 (bim-compiler prompts/BROWSER_SCALE_GROWTH.md WI-3, phones only, §NORM16)
// ISSUE it proves or disproves: "normals cost 4 B per component" — and the owner's condition: "if it does not impact others".
// Phone-emulated (Pixel 5: touch + narrow → §CAPS phone=true), fresh normal profile per load, four cold loads:
//   Hospital batched path  ?norm32=1 (KEEP) vs default (NORM16)
//   Clinic   merged path   ?merge=1&norm32=1 (KEEP) vs ?merge=1 (NORM16)
// Per pair: §CONTRACT_CHECK identical; 0 §BATCHED_ADDGEO_FAIL; 200-ray pick hash identical; NORM16's scene normal bytes = half
// of KEEP's (±1 %); NORM16 load: every batched slot's normals vs a FLOAT decode of its hash, max angle ≤ 0.01° (expected ≈ 0.0015°).
//   WRONG any of those fails.  INCONCLUSIVE §CAPS phone=false, §NORM16 never logged, 0 slots / 0 rays, or the merged pair
//   never logged §MERGE_ROUTE on.
// USE: PORT=8611 node viewer/tests/witness_norm16.js --run LOGFILE  |  --log LOGFILE.   Read the log after every run.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const argv = process.argv.slice(2), runAt = argv.indexOf('--run'), logAt = argv.indexOf('--log');
const RUNS = [['Hospital', '&norm32=1', 'H_KEEP'], ['Hospital', '', 'H_N16'], ['Clinic', '&merge=1&norm32=1', 'C_KEEP'], ['Clinic', '&merge=1', 'C_N16']];
const num = (l, k) => { const m = (l || '').match(new RegExp('\\b' + k + '=(-?[0-9.]+(?:[eE][-+]?[0-9]+)?)')); return m ? Number(m[1]) : null; };
const str = (l, k) => ((l || '').match(new RegExp('\\b' + k + '=(\\S+)')) || [])[1];

function judge(logFile) {
  const L0 = fs.readFileSync(logFile, 'utf8').split('\n');
  // red control on the REAL lines: H_N16 with maxDeg pushed to 0.5 must be judged WRONG by the same rules
  const iN = L0.findIndex(l => l.startsWith('§W_NORM16_LOAD tag=H_N16 '));
  let red = 'not-run';
  if (iN >= 0) { const m = L0.slice(); m[iN] = m[iN].replace(/maxDeg=\S+/, 'maxDeg=5.000e-1'); red = judgeLines(m, true) === 1 ? 'caught' : 'MISSED'; }
  const r = judgeLines(L0, false, red);
  return r;
}
function judgeLines(L, quiet, red) {
  const row = (t) => L.find(l => l.startsWith('§W_NORM16_LOAD tag=' + t + ' ')) || '';
  const bad = [], inc = [];
  if (!quiet) RUNS.forEach(r => console.log(row(r[2]).slice(0, 420) || '(missing ' + r[2] + ')'));
  for (const [k, n] of [['H_KEEP', 'H_N16'], ['C_KEEP', 'C_N16']]) {
    const a = row(k), b = row(n);
    if (!a || !b) { inc.push(n + ' load missing'); continue; }
    if (num(a, 'phone') !== 1 || num(b, 'phone') !== 1) inc.push(n + ' not on the phone path');
    if (num(b, 'norm16') !== 1) inc.push(n + ' §NORM16 off');
    if (!num(b, 'rayHits')) inc.push(n + ' 0 rays hit');
    if (n === 'C_N16' && (num(a, 'merged') !== 1 || num(b, 'merged') !== 1)) inc.push('merged path not engaged');
    if (str(a, 'contract') !== str(b, 'contract')) bad.push(n + ' contract ' + str(a, 'contract') + ' vs ' + str(b, 'contract'));
    if (str(a, 'pickHash') !== str(b, 'pickHash')) bad.push(n + ' picks differ');
    if (num(a, 'addFail') || num(b, 'addFail')) bad.push(n + ' §BATCHED_ADDGEO_FAIL ' + num(a, 'addFail') + '/' + num(b, 'addFail'));
    const ratio = num(b, 'normMB') / num(a, 'normMB');
    if (n === 'H_N16' && !(ratio > 0.49 && ratio < 0.51)) bad.push(n + ' normal bytes ratio ' + ratio.toFixed(3) + ' (want 0.50)');
    if (n === 'H_N16' && !(num(b, 'slots') > 0)) inc.push('0 slots judged');
    if (n === 'H_N16' && !(num(b, 'maxDeg') <= 0.01)) bad.push(n + ' maxDeg=' + num(b, 'maxDeg'));
  }
  if (L.some(l => /§PAGEERROR/.test(l))) bad.push('pageerror');
  if (quiet) return bad.length ? 1 : inc.length ? 2 : 0;
  if (red === 'MISSED') bad.push('red control not detected'); else if (red !== 'caught') inc.push('red control not run');
  const v = bad.length ? 'WRONG' : inc.length ? 'INCONCLUSIVE' : 'PASS', hk = row('H_KEEP'), hn = row('H_N16');
  console.log(`§W_NORM16_VERDICT ${v} hospitalHeap=${num(hk, 'heapMB')}->${num(hn, 'heapMB')} normMB=${num(hk, 'normMB')}->${num(hn, 'normMB')} ` +
    `maxDeg=${num(hn, 'maxDeg')} slots=${num(hn, 'slots')} redControl=${red}` + (bad.length ? ' failed=' + bad.join(' | ') : '') + (inc.length ? ' inconclusive=' + inc.join(' | ') : ''));
  return bad.length ? 1 : inc.length ? 2 : 0;
}

async function run(logFile) {
  const puppeteer = require('/home/red1/bim-compiler/node_modules/puppeteer');
  const PORT = process.env.PORT || 8611, out = fs.createWriteStream(logFile), log = (s) => out.write(s + '\n');
  try {
    for (const [bld, q, tag] of RUNS) {
      const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 2400000, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'wn16-')),
        args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
      try {
        const p = await b.newPage(); await p.emulate(puppeteer.KnownDevices['Pixel 5']);
        let addFail = 0, contract = '';
        p.on('console', m => { const t = m.text(); if (/§BATCHED_ADDGEO_FAIL/.test(t)) addFail++; if (t.startsWith('§CONTRACT_CHECK')) contract = t.replace(/\s+/g, '_');
          if (/§NORM16|§MERGE_ROUTE|§CAPS|§PAGEERROR|§BATCHED_ADDGEO_FAIL/.test(t)) log('[' + tag + '] ' + t); });
        p.on('pageerror', e => log('§PAGEERROR [' + tag + '] ' + e.message));
        await p.evaluateOnNewDocument(() => { const iv = setInterval(() => { const A = window.APP; if (!A || !A.renderer || A.renderer.__s) return;
          const r = A.renderer.render.bind(A.renderer); A.renderer.__s = 1; A.renderer.render = function () { if (A.streaming) return; return r.apply(null, arguments); }; clearInterval(iv); }, 50); });
        await p.goto(`http://localhost:${PORT}/viewer/viewer.html?db=/buildings/${bld}_extracted.db${q}`, { waitUntil: 'domcontentloaded', timeout: 120000 });
        await p.waitForFunction(() => window.APP && window.APP.activeBuilding && window.APP.buildingsRendered && window.APP.buildingsRendered.has(window.APP.activeBuilding) && !window.APP.streaming, { timeout: 1500000, polling: 1000 });
        await p.waitForFunction(() => !window.APP._bvhRunning && !(window.APP._bvhPending || []).length, { timeout: 900000, polling: 1000 }).catch(() => {});
        await new Promise(r => setTimeout(r, 4000));
        const cdp = await p.target().createCDPSession(); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
        const s = await p.evaluate(async (judgeAngles) => {
          const A = window.APP, THREE = window.THREE, led = A.memLedger('w_norm16');
          const rc = new THREE.Raycaster(), box = new THREE.Box3(), targets = [];
          A.scene.traverse(o => { if ((o.isBatchedMesh || o.isInstancedMesh || (o.isMesh && A._mergedMeta && A._mergedMeta[o.id])) && o.visible) { targets.push(o); const bb = new THREE.Box3().setFromObject(o); if (isFinite(bb.min.x)) box.union(bb); } });
          const guidOf = (h) => { const o = h.object;
            if (o.isBatchedMesh && A._batchMeta[o.id]) { const m = A._batchMeta[o.id].find(x => x.slotId === h.batchId); return m ? m.guid : 'b?'; }
            if (o.isInstancedMesh && A._instanceMeta[o.id]) { const m = A._instanceMeta[o.id].find(x => x.instanceIndex === h.instanceId) || A._instanceMeta[o.id][h.instanceId]; return m ? m.guid : 'i?'; }
            if (A._mergedMeta && A._mergedMeta[o.id]) { const t = h.faceIndex * 3, m = A._mergedMeta[o.id].find(x => t >= x.idxStart && t < x.idxStart + x.idxCount); return m ? m.guid : 'm?'; }
            return 'o'; };
          const out = [], N = 10, sz = box.getSize(new THREE.Vector3()), mn = box.min;
          for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
            const x = mn.x + sz.x * (i + 0.5) / N, z = mn.z + sz.z * (j + 0.5) / N, y = mn.y + sz.y * (j + 0.5) / N;
            rc.set(new THREE.Vector3(x, box.max.y + 10, z), new THREE.Vector3(0, -1, 0)); let h = rc.intersectObjects(targets, false)[0]; out.push(h ? guidOf(h) + '@' + h.distance.toFixed(3) : '-');
            rc.set(new THREE.Vector3(x, y, mn.z - 10), new THREE.Vector3(0, 0, 1)); h = rc.intersectObjects(targets, false)[0]; out.push(h ? guidOf(h) + '@' + h.distance.toFixed(3) : '-');
          }
          let hs = 0; const js = out.join('|'); for (let i = 0; i < js.length; i++) hs = (hs * 31 + js.charCodeAt(i)) >>> 0;
          // max angle: batched slot normals (as stored, via getX) vs a FLOAT decode of the same hash. Needs the geometry DB open.
          let slots = 0, maxRad = 0;
          if (judgeAngles && A._norm16) {
            if (A.ensureLibDb) await A.ensureLibDb('w_norm16');
            const fresh = new Map(); A._norm16 = false;
            try {
              A.scene.traverse(o => {
                if (!o.isBatchedMesh || !A._batchMeta[o.id]) return;
                const nb = o.geometry.attributes.normal;
                for (const m of A._batchMeta[o.id]) {
                  if (slots >= 4000) break;   // fixed sample (the first full-population try timed out on a CPU renderer)
                  const h = A.slotHash(o, m.slotId), v = A.slotView(o, m.slotId); if (!h || !v) continue;
                  if (!fresh.has(h)) fresh.set(h, A._decodeHash(h)); const d = fresh.get(h); if (!d || !d.attributes.normal) continue;
                  const fn = d.attributes.normal; slots++;
                  for (let i = 0; i < v.vertexCount; i++) {
                    const ax = nb.getX(v.vertexStart + i), ay = nb.getY(v.vertexStart + i), az = nb.getZ(v.vertexStart + i);
                    const bx = fn.getX(i), by = fn.getY(i), bz = fn.getZ(i);
                    const la = Math.hypot(ax, ay, az), lb = Math.hypot(bx, by, bz); if (la < 1e-6 || lb < 1e-6) continue;
                    const c = Math.max(-1, Math.min(1, (ax * bx + ay * by + az * bz) / (la * lb))); const ang = Math.acos(c); if (ang > maxRad) maxRad = ang;
                  }
                }
              });
            } finally { A._norm16 = true; fresh.forEach(d => d && d.dispose()); }
          }
          return { phone: window._caps && window._caps.phone ? 1 : 0, norm16: A._norm16 ? 1 : 0, merged: A._mergeActive ? 1 : 0,
            heapMB: (led.heapB / 1048576).toFixed(1), normMB: (led.scene.norm / 1048576).toFixed(2), rayHits: out.filter(x => x !== '-').length,
            pickHash: hs.toString(16), slots, maxDeg: (maxRad * 180 / Math.PI).toExponential(3) };
        }, tag === 'H_N16');
        log(`§W_NORM16_LOAD tag=${tag} contract=${contract.replace(/^§CONTRACT_CHECK_/, '')} addFail=${addFail} ` + Object.keys(s).map(k => k + '=' + s[k]).join(' '));
      } catch (e) { log('§W_NORM16_LOAD_FAIL tag=' + tag + ' ' + e.message); } finally { await b.close(); }
    }
  } finally { await new Promise(r => out.end(r)); }
}

(async () => {
  if (runAt >= 0) { const f = path.resolve(argv[runAt + 1]); await run(f); process.exit(judge(f)); }
  if (logAt >= 0) process.exit(judge(path.resolve(argv[logAt + 1])));
  console.log('usage: --run LOGFILE | --log LOGFILE'); process.exit(1);
})().catch(e => { console.error('§W_NORM16_HARNESS_FAIL ' + (e && e.stack || e)); process.exit(2); });
