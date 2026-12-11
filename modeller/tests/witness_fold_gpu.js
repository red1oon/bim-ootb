#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-FOLD-GPU: a re-fold frees what it removes, and clears the scene in linear time.
 * Spec: prompts/SPEC_INCREMENTAL_FOLD.md §3.5 F0a + F0b. Read the log after every run.
 * ISSUES (measured on main 827332c1, BIMCompiler scripts/modeller_probe/incr_fold_prespec_probe.js):
 *   F0a  foldChainToScene removed every mesh but never disposed it → GPU geometries grew on every re-fold
 *        (Duplex 199 → 983 after 3 re-folds, +784).
 *   F0b  the clear removed children from the FRONT (each removal shifts the array): Terminal 35,552 children took 504 ms.
 * CLAIMS (numbers off renderer.info + the shipped §FOLD-CLEAR line, never pixels):
 *   G1 DRAWN     the authored group was actually drawn: GPU geometries ≥ authored meshes (else INCONCLUSIVE, the check would judge nothing)
 *   G2 FLAT      Duplex: GPU geometries after 3 re-folds (each followed by a render) == before (growth 0)
 *   G3 LOGGED    ≥3 `§FOLD-CLEAR removed=<n>` lines, every n == the meshes in the group (the dispose ran on all of them; a page listener may add a fold)
 *   G4 LINEAR    Terminal (FOLD_GPU_BLDG=Terminal): the clear of 35,552 children logs ms ≤ 150 (main: 504 front-first)
 * Run: node modeller/tests/witness_fold_gpu.js (Duplex: G1-G3)  ·  FOLD_GPU_BLDG=Terminal (G3, G4; its group is not drawn in the open view, so G1/G2 print INCONCLUSIVE).
 */
'use strict';
const { runE2E } = require('./e2e_harness');

async function settle(t) {
  let last = -1, stable = 0;
  for (let i = 0; i < 300 && stable < 4; i++) {
    const n = await t.pg.evaluate(() => (window.Bonsai && window.Bonsai.oplog && window.Bonsai.oplog.db) ? window.Bonsai.oplog.length : -1);
    if (n > 0 && n === last) stable++; else stable = 0; last = n; await t.sleep(1000);
  }
  return last;
}

const BLDG = process.env.FOLD_GPU_BLDG || 'Duplex';
runE2E('W-FOLD-GPU', async (t) => {
  await t.open(BLDG);
  const ops = await settle(t);
  if (!(ops > 0)) { console.log('§W-FOLD-GPU building=' + BLDG + ' ops=' + ops + ' INCONCLUSIVE: the open seeded no op-log, nothing to judge'); t.slog.slice(-12).forEach(l => console.log('    slog: ' + l.slice(0, 200))); return; }
  const r = await t.pg.evaluate(async () => {
    const B = window.Bonsai, R = window.A.renderer, g = B.group();
    const meshes = g.children.filter(o => o.isMesh).length;
    R.render(window.A.scene, window.A.camera);
    const g0 = R.info.memory.geometries;
    window.__foldFull = true;   // §FOLD-INCR: an unchanged re-fold is now incremental (no clear) — this witness measures the FULL replay's clear
    const clears = [], before = [];
    const orig = console.log; console.log = function (...a) { const m = String(a[0]).match(/§FOLD-CLEAR removed=(\d+) ms=(\d+)/); if (m) clears.push([+m[1], +m[2]]); return orig.apply(console, a); };
    try { for (let k = 0; k < 3; k++) { before.push(g.children.filter(o => o.isMesh).length); await B.oplog._foldUpto(); R.render(window.A.scene, window.A.camera); } }
    finally { console.log = orig; }
    return { meshes, g0, g3: R.info.memory.geometries, clears, before };
  });
  console.log('§W-FOLD-GPU building=' + BLDG + ' ops=' + ops + ' meshes=' + r.meshes + ' gpuGeometries before=' + r.g0 + ' after3Refolds=' + r.g3 + ' clears=' + JSON.stringify(r.clears));
  const drawn = r.g0 >= r.meshes && r.meshes > 0;
  if (!drawn) console.log('  ⚠ G1/G2 INCONCLUSIVE: group not drawn (gpu ' + r.g0 + ' < meshes ' + r.meshes + ') — the GPU count judges nothing here');
  else { t.assert('G1 DRAWN', true, 'gpu ' + r.g0 + ' ≥ meshes ' + r.meshes); t.assert('G2 FLAT', r.g3 === r.g0, 'growth ' + (r.g3 - r.g0) + ' (main Duplex: +784)'); }
  t.assert('G3 LOGGED', r.clears.length >= 3 && r.clears.every(c => c[0] === r.meshes), 'clears ' + JSON.stringify(r.clears.map(c => c[0])) + ' each == group ' + r.meshes + ' (a page listener may add a fold of its own; every clear must free the whole group)');
  const big = r.clears.filter(c => c[0] > 30000);
  if (BLDG === 'Terminal') {
    if (!big.length) console.log('  ⚠ G4 INCONCLUSIVE: no clear of >30,000 meshes observed');
    else t.assert('G4 LINEAR', big.every(c => c[1] <= 150), 'removed ' + big[0][0] + ' in ' + big.map(c => c[1]).join('/') + ' ms (main: 504 front-first)');
  }
  t.assert('no page errors', t.errs.length === 0, 'n=' + t.errs.length + (t.errs.length ? ' ' + t.errs[0] : ''));
}, { protocolTimeout: 1800000 });
