#!/usr/bin/env node
// # ⚠ DO NOT REMOVE — W-BATCH-APPEND (bim-compiler prompts/BROWSER_SCALE_GROWTH.md WI-8 D4a, §BATCH_APPEND, 2026-12-11)
// ISSUE it proves or disproves: "every progressive flush builds NEW BatchedMeshes for buckets that already have one" (Hospital:
// 5,174 draws at stream end vs 3,692 when the whole building is one flush; ~1,677 of them are repeated batched buckets) — AND that
// appending into the earlier mesh changes nothing an element looks like or where it is.
// Two cold Hospital loads, fresh normal profile each: ?batchAppend=0 (as before) and the default. Per load, after stream end:
//   a signature row per element, from the registries the app itself uses (_batchMeta per BatchedMesh, _instanceMeta per
//   InstancedMesh, guidMap for a single Mesh — §SURFACE_R10 split openings, 48 on Hospital): guid · world matrix (1e-5) · visible · geometry vertex count · material type/colour/opacity/roughness/
//   metalness/transparent/side/vertexColors/map — sorted by guid, hashed; and the real draw calls of one full paint.
//   WRONG   §CONTRACT_CHECK differs · signature hash differs · any §BATCHED_ADDGEO_FAIL or §BATCH_APPEND_FAIL · draws not lower ·
//           §MEM_LEDGER sceneMB more than 1 % over the OFF load (growth slack kept) · GC-settled heap more than 2 % over OFF ·
//           rows ≠ streamed · a §PAGEERROR.
//   INCONCLUSIVE  a load lacks §CONTRACT_CHECK / §BATCH_APPEND, or the default load made 0 appends.
// Red control (in page, real rows): one row's material colour changed must change the hash.
// USE: PORT=8611 node viewer/tests/witness_batch_append.js --run LOGFILE  |  --log LOGFILE.   Read the log after every run.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const argv = process.argv.slice(2), runAt = argv.indexOf('--run'), logAt = argv.indexOf('--log');
const RUNS = [['OFF', '&batchAppend=0'], ['ON', '']];
const TAGS = /§CONTRACT_CHECK|§BATCH_APPEND|§BATCH_SHRINK|§BATCHED_ADDGEO_FAIL|§PAGEERROR|§W_BA_SIG|§MEM_LEDGER reason=stream_end/;
const num = (l, k) => { const m = (l || '').match(new RegExp('\\b' + k + '=(-?[0-9.]+)')); return m ? Number(m[1]) : null; };
const str = (l, k) => ((l || '').match(new RegExp('\\b' + k + '=(\\S+)')) || [])[1];

function judge(logFile) {
  const all = fs.readFileSync(logFile, 'utf8').split('\n');
  const of = (t) => all.filter(l => l.startsWith('[' + t + '] ')).map(l => l.slice(t.length + 3));
  const g = (L, re) => L.find(l => re.test(l)) || '';
  const off = of('OFF'), on = of('ON'), bad = [], inc = [];
  const cOff = g(off, /§CONTRACT_CHECK/).replace(/^.*§CONTRACT_CHECK/, ''), cOn = g(on, /§CONTRACT_CHECK/).replace(/^.*§CONTRACT_CHECK/, '');
  if (!cOff || !cOn) inc.push('missing §CONTRACT_CHECK'); else if (cOff !== cOn) bad.push('contract differs');
  const sOff = g(off, /§W_BA_SIG/), sOn = g(on, /§W_BA_SIG/), aOn = g(on, /§BATCH_APPEND on=/);
  if (!sOff || !sOn) inc.push('missing §W_BA_SIG'); else {
    if (str(sOff, 'hash') !== str(sOn, 'hash')) bad.push('signature hash differs ' + str(sOff, 'hash') + ' vs ' + str(sOn, 'hash'));
    if (num(sOn, 'rows') !== num(sOn, 'streamed') || num(sOff, 'rows') !== num(sOff, 'streamed')) bad.push('rows != streamed');
    if (!(num(sOn, 'draws') < num(sOff, 'draws'))) bad.push('draws not lower ' + num(sOff, 'draws') + ' -> ' + num(sOn, 'draws'));
    if (str(sOn, 'redHash') === str(sOn, 'hash')) bad.push('red control not detected');
  }
  // memory: appending must not keep growth slack (2026-12-12: ×1.5 slack cost phone Hospital +138 MB before §BATCH_SHRINK)
  const mOff = num(g(off, /§MEM_LEDGER reason=stream_end/), 'sceneMB'), mOn = num(g(on, /§MEM_LEDGER reason=stream_end/), 'sceneMB');
  if (mOff == null || mOn == null) inc.push('no §MEM_LEDGER sceneMB'); else if (mOn > mOff * 1.01) bad.push('scene bytes ' + mOff + ' -> ' + mOn + ' MB (> +1 %)');
  const hOff = num(sOff, 'heapGcMB'), hOn = num(sOn, 'heapGcMB');   // GC-settled heap after the signature pass
  if (hOff == null || hOn == null) inc.push('no heapGcMB'); else if (hOn > hOff * 1.02) bad.push('GC-settled heap ' + hOff + ' -> ' + hOn + ' MB (> +2 %)');
  if (!aOn) inc.push('no §BATCH_APPEND on the default load'); else if (!(num(aOn, 'appends') > 0)) inc.push('0 appends');
  if (all.some(l => /§BATCHED_ADDGEO_FAIL|§BATCH_APPEND_FAIL|§PAGEERROR/.test(l))) bad.push('ADDGEO/APPEND fail or pageerror');
  [['OFF', off], ['ON', on]].forEach(([t, L]) => console.log('§W_BA_LOAD tag=' + t + ' ' + g(L, /§W_BA_SIG/).replace(/^.*§W_BA_SIG /, '') + ' | ' + g(L, /§BATCH_APPEND on=/).replace(/^.*§BATCH_APPEND /, '')));
  const v = bad.length ? 'WRONG' : inc.length ? 'INCONCLUSIVE' : 'PASS';
  console.log(`§W_BATCH_APPEND_VERDICT ${v} draws OFF=${num(sOff, 'draws')} ON=${num(sOn, 'draws')} sceneMB OFF=${mOff} ON=${mOn} heapGcMB OFF=${num(sOff, 'heapGcMB')} ON=${num(sOn, 'heapGcMB')}` + (bad.length ? ' failed=' + bad.join(' | ') : '') + (inc.length ? ' inconclusive=' + inc.join(' | ') : ''));
  return v;
}

// In page: one signature row per element from the app's own registries, sorted, FNV-1a hashed; draws of one full paint.
function pageSignature() {
  const A = window.APP, rows = [], m = new A.THREE_Matrix4();
  const r5 = (x) => Math.round(x * 1e5) / 1e5;
  // a multi-material may be an array-like without .map in this page: index it with a plain loop
  const matSig = (mt) => { const a = (mt && mt.length !== undefined && !mt.isMaterial) ? mt : [mt], out = [];
    for (let i = 0; i < a.length; i++) { const x = a[i] || {}; out.push([x.type, x.color ? x.color.getHexString() : '-', x.opacity, x.roughness, x.metalness, x.transparent, x.side, x.vertexColors, !!x.map].join(',')); }
    return out.join(';'); };
  A.scene.traverse(o => {
    if (o.isBatchedMesh && A._batchMeta[o.id]) for (const e of A._batchMeta[o.id]) {
      o.getMatrixAt(e.slotId, m); m.premultiply(o.matrixWorld);
      const gi = o._instanceInfo[e.slotId].geometryIndex;
      rows.push([e.guid, m.elements.map(r5).join(','), o.getVisibleAt(e.slotId) && o.visible, o._geometryInfo[gi].vertexCount, matSig(o.material)].join('|'));
    } else if (o.isInstancedMesh && A._instanceMeta && A._instanceMeta[o.id]) A._instanceMeta[o.id].forEach((e, k) => {
      const idx = e.instanceIndex != null ? e.instanceIndex : k;
      o.getMatrixAt(idx, m); m.premultiply(o.matrixWorld);
      rows.push([e.guid, m.elements.map(r5).join(','), o.visible, o.geometry.attributes.position.count, matSig(o.material)].join('|'));
    });
    // single meshes that carry their own guid (§SURFACE_R10 split openings, §BATCHED_FAIL fallbacks)
    else if (o.isMesh && !o.isBatchedMesh && !o.isInstancedMesh && o.userData && o.userData.guid && A.guidMap[o.id] === o.userData.guid)
      rows.push([o.userData.guid, o.matrixWorld.elements.map(r5).join(','), o.visible, o.geometry.attributes.position.count, matSig(o.material)].join('|'));
  });
  rows.sort();
  const fnv = (arr) => { let h = 2166136261 >>> 0; for (const s of arr) for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(16); };
  const red = rows.slice(); if (red.length) { const p = red[0].split('|'); p[4] = p[4].replace(/^([^,]*),[0-9a-f]{6}/, '$1,123457'); red[0] = p.join('|'); }
  A.renderer.info.autoReset = false; A.renderer.info.reset(); A.renderer.render(A.scene, A.camera);
  const draws = A.renderer.info.render.calls; A.renderer.info.autoReset = true;
  return 'rows=' + rows.length + ' streamed=' + A.streamedCount + ' hash=' + fnv(rows) + ' redHash=' + fnv(red) + ' draws=' + draws + ' sceneObjects=' + A.scene.children.length;
}

async function run(logFile) {
  let puppeteer; try { puppeteer = require('puppeteer'); } catch (e) { puppeteer = require(path.join(os.homedir(), 'bim-compiler/node_modules/puppeteer')); }
  const PORT = process.env.PORT || 8611, BLD = process.env.BLD || 'Hospital', out = fs.createWriteStream(logFile);
  for (const [tag, q] of RUNS) {
    const b = await puppeteer.launch({ headless: 'new', protocolTimeout: 2400000, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'wba-')),
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
    try {
      const p = await b.newPage(); await p.setViewport({ width: 640, height: 360 });
      p.on('console', m => { const t = m.text(); if (TAGS.test(t)) out.write('[' + tag + '] ' + t.slice(0, 400) + '\n'); });
      p.on('pageerror', e => out.write('[' + tag + '] §PAGEERROR ' + e.message + '\n'));
      // CPU renderer: skip the paint while streaming only (same method as every BROWSER_SCALE_GROWTH load probe).
      await p.evaluateOnNewDocument(() => { const iv = setInterval(() => { const A = window.APP; if (!A || !A.renderer || A.renderer.__s) return;
        const r = A.renderer.render.bind(A.renderer); A.renderer.__s = 1; A.renderer.render = function () { if (A.streaming) return; return r.apply(null, arguments); }; clearInterval(iv); }, 50); });
      await p.goto(`http://localhost:${PORT}/viewer/viewer.html?db=/buildings/${BLD}_extracted.db${q}`, { waitUntil: 'domcontentloaded', timeout: 300000 });
      await p.waitForFunction(() => window.APP && window.APP.activeBuilding && window.APP.buildingsRendered && window.APP.buildingsRendered.has(window.APP.activeBuilding) && !window.APP.streaming, { timeout: 2400000, polling: 500 });
      await p.evaluate(() => { window.APP.THREE_Matrix4 = window.THREE.Matrix4; });
      const sig = await p.evaluate(pageSignature);
      const cdp = await p.target().createCDPSession(); await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage');
      const heapGc = await p.evaluate(() => (performance.memory.usedJSHeapSize / 1048576).toFixed(1));
      out.write('[' + tag + '] §W_BA_SIG ' + sig + ' heapGcMB=' + heapGc + '\n');
    } finally { await b.close(); }
  }
  await new Promise(r => out.end(r));
}

(async () => {
  if (runAt >= 0) await run(argv[runAt + 1]);
  const f = runAt >= 0 ? argv[runAt + 1] : argv[logAt + 1];
  if (!f) { console.log('USE: --run LOGFILE | --log LOGFILE'); process.exit(2); }
  const v = judge(f); process.exit(v === 'PASS' ? 0 : v === 'WRONG' ? 1 : 2);
})().catch(e => { console.error(e); process.exit(2); });
