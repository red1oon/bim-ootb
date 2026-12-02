#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-S10-SCALE (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S10-QUESTIONS 2). Read the §S10_SCALE log after every run.
 * ISSUE: the change ledger re-evaluates the conformity gate over EVERY edited part against the baseline AABBs after each commit/undo. On Duplex that is 6-31 ms. Does it stay interactive on
 *   the largest resident (Terminal, ~35,552 ARC ops)? The number is recorded, then judged against BUDGET_MS (a choice made here, adjustable by red1: a refresh over a second is a visible stall).
 *   T1 BASELINE-COST  time of one window.__gateBoxes() snapshot (the per-refresh input) and the box count.
 *   T2 ONE-EDIT       a programmatic GEOM_SCALE through Bonsai.oplog.commitGesture (the real commit path) -> the ledger line appears; its logged ms <= BUDGET_MS.
 *   T3 TEN-EDITS      nine more edited walls -> the line says 10 edits; its logged ms <= BUDGET_MS (the gate cost grows with the edited set).
 *   T4 UNDO           Ctrl+Z (real key) -> the line follows (edits drops by one) within the same budget.
 * A step that did not land is INCONCLUSIVE, never PASS.
 */
'use strict';
const path = require('path');
const { runE2E } = require('./e2e_harness');
const BUDGET_MS = Number(process.env.S10_BUDGET_MS || 1000);
const verdict = []; const V = (n, s, d) => { verdict.push(s); console.log('§S10_SCALE ' + n + ' ' + s + ' ' + d); };
runE2E('W-S10-SCALE', async (t) => {
  const pg = t.pg;
  const ledLogs = () => t.slog.filter(l => /^§S10-LEDGER /.test(l));
  const kv = (l, k) => { const m = (l || '').match(new RegExp(k + '=([^ ]+)')); return m ? m[1] : null; };
  const waitLedger = async (edits, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const l = ledLogs().slice(-1)[0]; if (l && Number(kv(l, 'edits')) === edits) return { line: l, waitedMs: Date.now() - t0 }; await t.sleep(250); } return null; };
  await t.open('Terminal', { noFit: true });
  let last = -1, stable = 0, meshes = 0;
  for (let i = 0; i < 60; i++) { meshes = await pg.evaluate(() => window.Bonsai.group().children.filter(o => o.isMesh).length); if (meshes > 0 && meshes === last) { if (++stable >= 3) break; } else stable = 0; last = meshes; await t.sleep(2000); }
  await t.sleep(2500);   // the ledger's baseline poll (500 ms) takes its snapshot once the parts exist
  const base = await pg.evaluate(() => { const t0 = performance.now(); const b = window.__gateBoxes(); return { ms: +(performance.now() - t0).toFixed(1), n: Object.keys(b).length }; });
  V('T1 BASELINE-COST', meshes > 0 && base.n > 0 ? 'PASS' : 'INCONCLUSIVE', 'meshes=' + meshes + ' boxes=' + base.n + ' gateBoxesMs=' + base.ms);
  if (!(base.n > 0)) return;
  // ten above-grade walls without riders (as the S8/S10 witnesses pick them)
  const walls = await pg.evaluate(() => { const O = window.Bonsai.oplog, ops = O._geomOps(), out = [];
    for (const o of ops) { const P = o.parameters || {}; if (!/Wall/i.test(P.ifc_class || '') || !P.bbox) continue; const pl = P.placement || {}; if (!(Math.abs(pl.rotX || 0) < 1e-6 && Math.abs(pl.rotY || 0) < 1e-6)) continue; if ((pl.z || 0) < -0.01) continue;
      if (window.SdgCascade.ridersFor([o.id], window.__arcGuidByFid, window.__arcFidByGuid, window.swXEdges.fills, new Set([o.id])).length) continue; out.push(o.id); if (out.length >= 10) break; }
    return out; });
  if (walls.length < 10) { V('T2 ONE-EDIT', 'INCONCLUSIVE', 'only ' + walls.length + ' rider-free walls'); return; }
  const scale = (f) => pg.evaluate(async (fid) => { await window.Bonsai.oplog.commitGesture([{ op_type: 'GEOM_SCALE', params: { parent: fid, fx: 1, fy: 1.25, fz: 1 } }]); }, f);
  await scale(walls[0]);
  const r1 = await waitLedger(1, 120000);
  V('T2 ONE-EDIT', r1 ? (Number(kv(r1.line, 'ms')) <= BUDGET_MS ? 'PASS' : 'FAIL') : 'INCONCLUSIVE', r1 ? 'ledgerMs=' + kv(r1.line, 'ms') + ' budget=' + BUDGET_MS + ' commitToLineMs=' + r1.waitedMs + ' line=' + r1.line : 'the ledger line never appeared in 120 s');
  if (!r1) return;
  for (let i = 1; i < 10; i++) await scale(walls[i]);
  const r10 = await waitLedger(10, 240000);
  V('T3 TEN-EDITS', r10 ? (Number(kv(r10.line, 'ms')) <= BUDGET_MS ? 'PASS' : 'FAIL') : 'INCONCLUSIVE', r10 ? 'ledgerMs=' + kv(r10.line, 'ms') + ' budget=' + BUDGET_MS + ' line=' + r10.line : 'the 10-edit ledger never appeared');
  if (!r10) return;
  // the last edited wall's OWN S8 figure (before the undo): a stretch of the thickness axis changes no area, so its cost may legitimately be 0
  const d10 = await pg.evaluate((f) => { const ED = window.EditDelta, O = window.Bonsai.oplog; return window.OpenBuildingDb.get().then(db => { const g = window.__arcGuidByFid[f], net = ED.netEdits(O._geomOps().slice(0, O.cursor)).get(f);
    const d = ED.deltaForEdit(db, g, net, ED.envFromGlobals(), (x) => window.EditDeltaUI.opRecord(x, db)); return d ? { rate: d.rate, qB: d.qtyBefore, qA: d.qtyAfter, cost0dp: d.costDelta } : null; }); }, walls[9]);
  const cost10 = Number(kv(r10.line, 'costDelta'));
  const nBefore = ledLogs().length;
  await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control');
  const r9 = await waitLedger(9, 120000);
  if (r9 && d10) { const drop = cost10 - Number(kv(r9.line, 'costDelta')), expect = d10.rate * (d10.qA - d10.qB);
    const lastUndone = await pg.evaluate(() => { const r = window.Bonsai.oplog.db.exec("SELECT op_type, parameters FROM kernel_ops WHERE undone=1 ORDER BY id DESC LIMIT 1"); return r.length ? JSON.parse(r[0].values[0][1]).parent : null; });
    V('T4b UNDO-CONSISTENT', lastUndone === walls[9] && Math.abs(drop - expect) <= 0.1 ? 'PASS' : 'FAIL', 'undone parent=' + lastUndone + ' (expected ' + walls[9] + ') costDrop=' + drop.toFixed(3) + ' that wall alone: rate ' + d10.rate + ' x (qty ' + d10.qB.toFixed(3) + ' -> ' + d10.qA.toFixed(3) + ') = ' + expect.toFixed(3) + ' (S8 0dp ' + d10.cost0dp + ')'); }
  V('T4 UNDO', r9 ? (Number(kv(r9.line, 'ms')) <= BUDGET_MS ? 'PASS' : 'FAIL') : 'INCONCLUSIVE', r9 ? 'ledgerMs=' + kv(r9.line, 'ms') + ' budget=' + BUDGET_MS + ' line=' + r9.line : 'the ledger did not follow the undo (logs ' + nBefore + '->' + ledLogs().length + ')');
}).then(() => { const v = verdict.every(x => x === 'PASS') ? 'PASS' : (verdict.includes('FAIL') ? 'FAIL' : 'INCONCLUSIVE'); console.log('§S10_SCALE VERDICT ' + v + ' ' + verdict.join(',')); process.exit(v === 'FAIL' ? 1 : 0); });
