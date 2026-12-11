#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-FOLD-INCR-PARITY + W-FOLD-INCR-COST: an edit re-derives only the features it touches, and the scene it leaves
 * is IDENTICAL to a full replay of the log. Spec: prompts/SPEC_INCREMENTAL_FOLD.md §3 (§3.6). Read the log after every run.
 * ISSUE: every edit replayed the whole log into a cleared scene (Terminal 2.4–4.1 s per edit, §AUTHOR-FEASIBILITY RESULT). A partial
 *   update is only worth having if it can never silently diverge from the replayed truth — this witness is that guarantee.
 * METHOD: after every step (real oplog paths: commit / commitGesture / undo / redo / scrubTo / deleteFeature), snapshot the scene per
 *   featureId — vertex count, FNV-1a hash of the position bytes, AABB (1e-6 m), visible, colour, anchor — then force a FULL replay of
 *   the same cursor (window.__foldFull) and snapshot again. Any per-fid difference = WRONG.
 * CLAIMS (per step i):
 *   P<i> PARITY   incremental scene == full replay (0 fids differ, same fid set)
 *   I<i> INCR     the step took the incremental path (§FOLD-INCR line). A step that fell back (§FOLD-INCR-FALLBACK) proves nothing about
 *                 the incremental path → INCONCLUSIVE, never PASS (its parity is then full-vs-full)
 *   C1  COST      (Terminal) one GEOM_MOVE commit: the §FOLD-INCR ms ≤ 100 (main: 2.4–4.1 s re-fold)
 * RED control: FOLD_INCR_RED=1 drops GEOM_ROTATE from the touch set (window.__foldIncrDrop) → P2 MUST fail; if it passes, the witness
 *   is blind and its greens mean nothing.
 * Not covered (said, not hidden): GEOM_GRID_MOVE (its commands need a real grid gesture); worker-path ops (they fall back by design).
 * Run: BLDG=SampleCastle|Terminal|Duplex node modeller/tests/witness_fold_incr_parity.js
 */
'use strict';
const { runE2E } = require('./e2e_harness');
const BLDG = process.env.BLDG || 'SampleCastle';
const RED = !!process.env.FOLD_INCR_RED;

runE2E('W-FOLD-INCR-PARITY', async (t) => {
  const pg = t.pg;
  await t.open(BLDG);
  let last = -1, stable = 0;
  for (let i = 0; i < 300 && stable < 4; i++) { const n = await pg.evaluate(() => (window.Bonsai && window.Bonsai.oplog && window.Bonsai.oplog.db) ? window.Bonsai.oplog.length : -1); if (n > 0 && n === last) stable++; else stable = 0; last = n; await t.sleep(1000); }
  if (!(last > 0)) { console.log('§W-FOLD-INCR building=' + BLDG + ' INCONCLUSIVE: the open seeded no op-log'); return; }
  const pick = await pg.evaluate((red) => {
    window.__foldIncrDrop = red ? 'GEOM_ROTATE' : null;
    window.__fiLines = []; const o = console.log; console.log = function (...a) { const s = String(a[0]); if (/§FOLD-INCR/.test(s)) window.__fiLines.push(s); return o.apply(console, a); };
    const B = window.Bonsai, ops = B.oplog._geomOps(), prom = B._computeSeeds(ops).promoted;
    const ins = ops.filter(x => x.op_type === 'GEOM_INSERT' && !prom.has(x.id) && !x.parameters.anchorOnly && B.meshFor(x.id) &&
      !(x.parameters.placement && (x.parameters.placement.rotX || x.parameters.placement.rotY)));
    window.__snap = () => {
      const out = {};
      for (const m of B.group().children) {
        if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length);
        let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, r = (v) => Math.round(v * 1e6);
        const k = String(m.userData.featureId); const rec = [p.count, h, r(b.min.x), r(b.min.y), r(b.min.z), r(b.max.x), r(b.max.y), r(b.max.z), m.visible ? 1 : 0,
          m.material && m.material.color ? m.material.color.getHex() : -1, m.userData.anchor ? 1 : 0].join(',');
        out[k] = out[k] ? out[k] + '|' + rec : rec;
      }
      return out;
    };
    return { n: ops.length, fids: ins.slice(0, 3).map(x => x.id), pool: ins.length };
  }, RED);
  console.log('§W-FOLD-INCR building=' + BLDG + ' ops=' + pick.n + ' hostInserts=' + pick.pool + ' picked=' + JSON.stringify(pick.fids) + (RED ? ' RED-CONTROL(drop GEOM_ROTATE)' : ''));
  if (pick.fids.length < 3) { console.log('  ⚠ INCONCLUSIVE: fewer than 3 host-path inserts to edit'); return; }
  const [a, b, c] = pick.fids;
  const steps = [
    ['move a', `await O.commit({ op_type: 'GEOM_MOVE', parameters: { parent: ${a}, dx: 0.25, dy: 0, dz: 0 } }, {})`],
    ['rotate b', `await O.commit({ op_type: 'GEOM_ROTATE', parameters: { parent: ${b}, drot: 15 } }, {})`],
    ['scale c', `await O.commit({ op_type: 'GEOM_SCALE', parameters: { parent: ${c}, fx: 1.2, fy: 1, fz: 1 } }, {})`],
    ['gesture a+b', `await O.commitGesture([{ op_type: 'GEOM_MOVE', params: { parent: ${a}, dx: 0, dy: 0.3, dz: 0 } }, { op_type: 'GEOM_MOVE', params: { parent: ${b}, dx: 0, dy: 0.3, dz: 0 } }])`],
    ['room move a+c', `await O.commit({ op_type: 'GEOM_ROOM_MOVE', parameters: { members: [{ featureId: ${a} }, { featureId: ${c} }], dx: 0.1, dy: 0.1, dz: 0 } }, {})`],
    ['undo', `await O.undo()`],
    ['redo', `await O.redo()`],
    ['scrub back 3', `await O.scrubTo(O.cursor - 3)`],
    ['scrub forward', `await O.scrubTo(O.length)`],
    ['delete b', `await O.deleteFeature(${b})`],
  ];
  let i = 0;
  for (const [name, src] of steps) {
    i++;
    const r = await pg.evaluate(async (src) => {
      const O = window.Bonsai.oplog; window.__fiLines = [];
      const t0 = performance.now();
      await (new Function('O', 'return (async () => { ' + src + '; })()'))(O);
      const wall = performance.now() - t0, lines = window.__fiLines.slice();
      const inc = window.__snap();
      window.__foldFull = true; try { await O._foldUpto(O.cursor); } finally { window.__foldFull = false; }
      const full = window.__snap();
      const keys = new Set(Object.keys(inc).concat(Object.keys(full)));
      const diff = []; for (const k of keys) if (inc[k] !== full[k]) diff.push(k);
      return { wall, lines, fids: keys.size, diff: diff.slice(0, 5), ndiff: diff.length };
    }, src);
    const incLine = r.lines.find(l => /§FOLD-INCR changed=/.test(l)), fb = r.lines.find(l => /FALLBACK/.test(l));
    console.log('§W-FOLD-INCR step=' + i + ' "' + name + '" wallMs=' + Math.round(r.wall) + ' fids=' + r.fids + ' differ=' + r.ndiff + (r.ndiff ? ' e.g. ' + JSON.stringify(r.diff) : '') + ' | ' + (incLine || fb || 'no §FOLD-INCR line'));
    t.assert('P' + i + ' PARITY ' + name, r.ndiff === 0 && r.fids > 0, r.ndiff + ' of ' + r.fids + ' fids differ from the full replay');
    if (incLine) t.assert('I' + i + ' INCR ' + name, true, incLine.replace(/^.*§FOLD-INCR /, ''));
    else console.log('  ⚠ I' + i + ' INCONCLUSIVE ' + name + ': no incremental fold (' + (fb ? fb.replace(/^.*REASON=|^.*reason=/, 'reason=') : 'no line') + ') — P' + i + ' compared full vs full');
    if (BLDG === 'Terminal' && i === 1 && incLine) { const ms = +((incLine.match(/ms=(\d+)/) || [])[1]); t.assert('C1 COST one move', ms <= 100, 'fold ' + ms + ' ms (main: 2.4–4.1 s); commit wall ' + Math.round(r.wall) + ' ms'); }
  }
  t.assert('no page errors', t.errs.length === 0, 'n=' + t.errs.length + (t.errs.length ? ' ' + t.errs[0] : ''));
}, { protocolTimeout: 1800000 });
