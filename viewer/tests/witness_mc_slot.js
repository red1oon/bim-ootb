#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-MC-SLOT (bim-compiler prompts/BROWSER_SCALE_GROWTH.md WI-1 part P1, §MC_SLOT SPEC 2026-12-11)
// ISSUE it proves or disproves: "a reader moved off meshCache/slotGeo would see DIFFERENT geometry". WI-1 P2 will drop the
// source copies a BatchedMesh already holds; P1 moves every reader to A.slotView / A.slotBox / A.slotGeometry / A.geoFor
// first. This witness compares the NEW access path against the OLD one over the WHOLE population, in the page:
//   every batched slot:  slotView vertices == slotGeo vertices (exact), batched index == vertexStart + source index (exact),
//                        slotBox == source boundingBox (1e-6), slotHash resolves to the very same meshCache object;
//   every cached hash:   A._decodeHash(hash) == meshCache[hash] (position / normal / index arrays, exact).
//   WRONG        any mismatch.  INCONCLUSIVE  zero slots or zero hashes judged.  PASS  otherwise.
// Red control (in page): the same slot comparison against the NEXT slot's geometry must report mismatches, else the
// comparison cannot fail and the verdict is WRONG.
// USE: PORT=8611 BLD=Hospital node viewer/tests/witness_mc_slot.js --run LOGFILE   |   --log LOGFILE (judge only)
// Read the log after every run. Exit: 0 PASS · 1 WRONG · 2 INCONCLUSIVE.
'use strict';
const fs = require('fs');
const path = require('path');
const argv = process.argv.slice(2);
const runAt = argv.indexOf('--run'), logAt = argv.indexOf('--log');

function judge(logFile) {
  const text = fs.readFileSync(logFile, 'utf8');
  const line = text.split('\n').find(l => l.startsWith('§W_MC_SLOT_RESULT ')) || '';
  const n = (k) => { const m = line.match(new RegExp('\\b' + k + '=(-?\\d+)')); return m ? Number(m[1]) : null; };
  const errs = text.split('\n').filter(l => l.startsWith('§PAGEERROR') || l.includes('§MC_REFETCH_MISS'));
  console.log(line || '§W_MC_SLOT_RESULT (absent)');
  errs.slice(0, 5).forEach(l => console.log('  ' + l));
  if (!line) { console.log('§W_MC_SLOT_VERDICT INCONCLUSIVE — no result line'); return 2; }
  const slots = n('slots'), hashes = n('decodeCompared');
  if (!slots || !hashes) { console.log(`§W_MC_SLOT_VERDICT INCONCLUSIVE — slots=${slots} decodeCompared=${hashes} (nothing judged)`); return 2; }
  const bad = ['viewMismatch', 'indexMismatch', 'boxMismatch', 'hashMissing', 'hashNotSame', 'decodeMismatch', 'decodeNull']
    .filter(k => n(k) !== 0);
  // replay decodes must leave the load's §DUCT_SILHOUETTE budget where the stream left it: counter read right before and
  // right after this witness's own decodes (the shipped §DUCT_SILHOUETTE line is printed mid-stream, at §PHOTO_PREWARM,
  // so it is NOT the end-of-load value — first draft of this check compared against it and was itself WRONG).
  if (n('silAddedVertsBefore') !== n('silAddedVertsAfter')) bad.push(`silBudgetMoved before=${n('silAddedVertsBefore')} after=${n('silAddedVertsAfter')}`);
  const redOk = n('redMismatch') > 0;
  if (!redOk) bad.push('redControl-could-not-fail');
  if (errs.length) bad.push('pageerror-or-refetch-miss=' + errs.length);
  console.log(`§W_MC_SLOT_VERDICT ${bad.length ? 'WRONG' : 'PASS'} slots=${slots} decodeCompared=${hashes} redMismatch=${n('redMismatch')}` +
    (bad.length ? ' failed=' + bad.join(',') : ''));
  return bad.length ? 1 : 0;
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
    await p.evaluateOnNewDocument(() => {   // §PROBE_RENDER_SKIP (§R12): swiftshader frames starve streamTick; memory/data are render-independent
      const iv = setInterval(() => {
        const A = window.APP; if (!A || !A.renderer || A.renderer.__skip) return;
        const real = A.renderer.render.bind(A.renderer); A.renderer.__skip = true;
        A.renderer.render = function () { if (A.streaming) return; return real.apply(null, arguments); };
        clearInterval(iv);
      }, 50);
    });
    log(`§W_MC_SLOT_RUN url=${url} t=${new Date().toISOString()}`);
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await p.waitForFunction(() => window.APP && window.APP.activeBuilding && window.APP.buildingsRendered &&
      window.APP.buildingsRendered.has(window.APP.activeBuilding), { timeout: 1500000, polling: 1000 });
    const r = await p.evaluate(() => {
      const A = window.APP, THREE = window.THREE;
      const st0 = window.SilhouetteRefine && window.SilhouetteRefine.stats();
      const c = { silAddedVertsBefore: st0 ? st0.addedVerts : -1, slots: 0, viewMismatch: 0, indexMismatch: 0, boxMismatch: 0, hashMissing: 0, hashNotSame: 0, redMismatch: 0,
        decodeCompared: 0, decodeMismatch: 0, decodeNull: 0, batchedMeshes: 0 };
      const box = new THREE.Box3();
      function sameSlot(v, g) {   // returns [vertsEqual, indexEqual]
        const sp = g.attributes.position.array, bp = v.position.array, isz = v.position.itemSize;
        if (v.vertexCount !== g.attributes.position.count) return [false, false];
        let okV = true;
        for (let i = 0; i < sp.length; i++) if (bp[v.vertexStart * isz + i] !== sp[i]) { okV = false; break; }
        // triangles compared as a SET (each rotated to its smallest corner): three-mesh-bvh reorders a cached geometry's
        // index in place when it builds the BVH (W-MC-SLOT DIAG 2026-12-11: 5,020/5,020 index mismatches were the same set).
        let okI = true;
        if (g.index) okI = v.indexCount === g.index.count &&
          triKey(i => v.index.getX(v.indexStart + i), v.indexCount, v.vertexStart) === triKey(i => g.index.getX(i), g.index.count, 0);
        return [okV, okI];
      }
      function triKey(get, n, off) {
        const a = []; for (let t = 0; t + 2 < n; t += 3) { const q = [get(t) - off, get(t + 1) - off, get(t + 2) - off]; const k = q.indexOf(Math.min(q[0], q[1], q[2])); a.push(q[k] + ',' + q[(k + 1) % 3] + ',' + q[(k + 2) % 3]); }
        return a.sort().join(';');
      }
      const prevBySize = [];
      A.scene.traverse(o => {
        if (!o.isBatchedMesh || !A._batchMeta || !A._batchMeta[o.id]) return;
        c.batchedMeshes++;
        const sg = o.userData.slotGeo || {}, meta = A._batchMeta[o.id];
        for (const m of meta) {
          const g = sg[m.slotId]; if (!g) continue;
          const v = A.slotView(o, m.slotId); c.slots++;
          if (!v) { c.viewMismatch++; continue; }
          const [okV, okI] = sameSlot(v, g); if (!okV) c.viewMismatch++; if (!okI) c.indexMismatch++;
          if (!g.boundingBox) g.computeBoundingBox();
          A.slotBox(o, m.slotId, box);
          const d = Math.max(Math.abs(box.min.x - g.boundingBox.min.x), Math.abs(box.min.y - g.boundingBox.min.y), Math.abs(box.min.z - g.boundingBox.min.z),
            Math.abs(box.max.x - g.boundingBox.max.x), Math.abs(box.max.y - g.boundingBox.max.y), Math.abs(box.max.z - g.boundingBox.max.z));
          if (!(d <= 1e-6)) c.boxMismatch++;
          const h = A.slotHash(o, m.slotId);
          if (!h) c.hashMissing++; else if (A.meshCache[h] !== g) c.hashNotSame++;
          if (A.slotGeometry(o, m.slotId) !== g) c.hashNotSame++;
          // red control: this slot's view against a DIFFERENT geometry of the same vertex count must mismatch
          const other = prevBySize[g.attributes.position.count];
          if (other && other !== g) { const [rv, ri] = sameSlot(v, other); if (!rv || !ri) c.redMismatch++; }
          prevBySize[g.attributes.position.count] = g;
        }
      });
      // P2 invariant: what geoFor would decode for a slot's hash == what the batch holds for that slot (the batch is the truth
      // once the source copy is gone). One decode per hash, compared against EVERY slot carrying it.
      const fresh = new Map();
      A.scene.traverse(o => {
        if (!o.isBatchedMesh || !A._batchMeta || !A._batchMeta[o.id]) return;
        for (const m of A._batchMeta[o.id]) {
          const h = A.slotHash(o, m.slotId), v = A.slotView(o, m.slotId); if (!h || !v) continue;
          if (!fresh.has(h)) fresh.set(h, A._decodeHash(h));
          const d = fresh.get(h); c.decodeCompared++;
          if (!d) { c.decodeNull++; continue; }
          const [okV, okI] = sameSlot(v, d); if (!okV || !okI) c.decodeMismatch++;
        }
      });
      fresh.forEach(d => d && d.dispose());
      c.decodeHashes = fresh.size;
      const st = window.SilhouetteRefine && window.SilhouetteRefine.stats(); c.silAddedVertsAfter = st ? st.addedVerts : -1;
      return c;
    });
    log('§W_MC_SLOT_RESULT ' + Object.keys(r).map(k => k + '=' + r[k]).join(' '));
    // DIAG: name WHAT differs, so a mismatch is a lead, not a number. Index mismatches are tested against a FRESH decode too:
    // batch == fresh decode while source != fresh decode means the cached source was mutated after the batch was built.
    const dg = await p.evaluate(() => {
      const A = window.APP, out = { idx: [], dec: [], idxVsFresh: { eqFresh: 0, neFresh: 0, sameTriSet: 0 }, decKinds: {} };
      const triSet = (get, n, off) => { const a = []; for (let t = 0; t + 2 < n; t += 3) { const q = [get(t) - off, get(t + 1) - off, get(t + 2) - off]; const k = q.indexOf(Math.min(...q)); a.push(q[k] + ',' + q[(k + 1) % 3] + ',' + q[(k + 2) % 3]); } return a.sort().join(';'); };
      A.scene.traverse(o => {
        if (!o.isBatchedMesh || !A._batchMeta || !A._batchMeta[o.id]) return;
        const sg = o.userData.slotGeo || {};
        for (const m of A._batchMeta[o.id]) {
          const g = sg[m.slotId]; if (!g || !g.index) continue; const v = A.slotView(o, m.slotId); if (!v) continue;
          let bad = v.indexCount !== g.index.count;
          if (!bad) for (let i = 0; i < g.index.count; i++) if (v.index.getX(v.indexStart + i) !== v.vertexStart + g.index.getX(i)) { bad = true; break; }
          if (!bad) continue;
          const h = A.slotHash(o, m.slotId), f = A._decodeHash(h);
          let eqF = !!(f && f.index && f.index.count === v.indexCount);
          if (eqF) for (let i = 0; i < f.index.count; i++) if (v.index.getX(v.indexStart + i) !== v.vertexStart + f.index.getX(i)) { eqF = false; break; }
          if (eqF) out.idxVsFresh.eqFresh++; else out.idxVsFresh.neFresh++;
          if (triSet(i => v.index.getX(v.indexStart + i), v.indexCount, v.vertexStart) === triSet(i => g.index.getX(i), g.index.count, 0)) out.idxVsFresh.sameTriSet++;
          if (out.idx.length < 4) out.idx.push({ hash: h, cls: m.ifcClass, bCount: v.indexCount, sCount: g.index.count, b: Array.from({ length: 9 }, (_, i) => v.index.getX(v.indexStart + i) - v.vertexStart), s: Array.from(g.index.array.slice(0, 9)), sType: g.index.array.constructor.name, ud: Object.keys(g.userData || {}).join('|') });
          if (f) f.dispose();
        }
      });
      const sceneG = new Set(); A.scene.traverse(o => { if (o.isMesh && o.geometry) sceneG.add(o.geometry); });
      for (const h in A.meshCache) {
        const g = A.meshCache[h], d = A._decodeHash(h); if (!g || !d) continue;
        const diff = [];
        for (const k of new Set([...Object.keys(g.attributes), ...Object.keys(d.attributes)])) {
          const a = g.attributes[k] && g.attributes[k].array, b = d.attributes[k] && d.attributes[k].array;
          if (!a || !b) { diff.push(k + (a ? ':onlyCached' : ':onlyFresh')); continue; }
          if (a.length !== b.length) { diff.push(k + ':len' + a.length + 'v' + b.length); continue; }
          let md = 0; for (let i = 0; i < a.length; i++) md = Math.max(md, Math.abs(a[i] - b[i])); if (md) diff.push(k + ':maxd' + md.toExponential(1));
        }
        const ia = g.index && g.index.array, ib = d.index && d.index.array;
        if (!!ia !== !!ib) diff.push('index:presence'); else if (ia && (ia.length !== ib.length || ia.some((x, i) => x !== ib[i]))) diff.push('index:' + (ia.length === ib.length ? 'order' : 'len' + ia.length + 'v' + ib.length));
        if (diff.length) {
          const key = diff.map(x => x.replace(/maxd.*/, 'maxd').replace(/len\d+v\d+/, 'len')).join(',') + (sceneG.has(g) ? ' [instanced]' : ' [batchOnly]');
          out.decKinds[key] = (out.decKinds[key] || 0) + 1;
          if (out.dec.length < 4) out.dec.push({ hash: h, diff: diff.join(','), ud: Object.keys(g.userData || {}).join('|'), udFresh: Object.keys(d.userData || {}).join('|') });
        }
        d.dispose();
      }
      return out;
    });
    log('§W_MC_SLOT_DIAG ' + JSON.stringify(dg));
  } finally { await b.close(); await new Promise(r => out.end(r)); }
}

(async () => {
  if (runAt >= 0) { const f = path.resolve(argv[runAt + 1]); await run(f); process.exit(judge(f)); }
  if (logAt >= 0) process.exit(judge(path.resolve(argv[logAt + 1])));
  console.log('usage: --run LOGFILE | --log LOGFILE'); process.exit(1);
})().catch(e => { console.error('§W_MC_SLOT_HARNESS_FAIL ' + (e && e.stack || e)); process.exit(2); });
