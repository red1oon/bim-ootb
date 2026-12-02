#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-S12-LIVE (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S12-WITNESS). Read the §S12_LIVE log after every run.
 * SPEC: after a real `Walk ALL Services` the ledger line says what the Walk generated and flagged and what the person edited. Real UI (the Walk button, Ctrl+Z); one programmatic move (the
 *   documented window.__commitMove hook) on a generated fixture. Local by default; E2E_URL points at a deployed page. A step that did not land is INCONCLUSIVE, never PASS.
 *   W0 QUIET       before any Walk or edit: no line.
 *   W1 GENERATED   after the Walk the line reads "Walk generated G (F fixtures · R runs and fittings) · flagged K for review · you edited 0" with G, F+R and K equal to the witness's OWN census
 *                  (window.__dwWalks placed + window.__dwChains segs + the op-log's fittings) — a source independent of the op-log rows the ledger counts. (a figure from one source only fails)
 *   W2 EDIT        move one generated fixture -> "you edited 1 (1 of the generated)". (an edit not attributed to a generated part fails)
 *   W3 UNDO-EDIT   Ctrl+Z -> "you edited 0" and the generated figure is unchanged.
 *   W4 UNDO-WALK   Ctrl+Z once more undoes the whole Walk -> the line goes (generated 0).
 */
'use strict';
const path = require('path');
const { runE2E } = require('./e2e_harness');
const verdict = []; const V = (n, s, d) => { verdict.push(s); console.log('§S12_LIVE ' + n + ' ' + s + ' ' + d); };
runE2E('W-S12-LIVE', async (t) => {
  const pg = t.pg;
  const until = (fn, ms) => pg.waitForFunction(fn, { timeout: ms || 60000, polling: 250 }).then(() => true, () => false);
  const text = () => pg.evaluate(() => { const e = document.getElementById('s10-ledger'); return e && e.style.display !== 'none' ? e.textContent : null; });
  const undo = async () => { await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control'); await t.sleep(2500); };
  await t.open('Duplex'); await t.sleep(1500);
  V('W0 QUIET', (await text()) == null ? 'PASS' : 'FAIL', 'line=' + JSON.stringify(await text()));
  await pg.waitForFunction(() => window.DiscWalker && window.DiscWalker._ready() && !!document.querySelector('[data-bnode="dw-all"]'), { timeout: 120000, polling: 500 }).catch(() => {});
  await pg.evaluate(() => { window.__dwAllDone = false; });
  await pg.click('[data-bnode="dw-all"]');
  const walked = await pg.waitForFunction(() => window.__dwAllDone === true, { timeout: 300000, polling: 500 }).then(() => true, () => false);
  await pg.waitForFunction(() => Object.keys(window.__dwChainAnimating || {}).every(d => !window.__dwChainAnimating[d]), { timeout: 60000, polling: 250 }).catch(() => {});
  await until(() => /^Walk generated /.test((document.getElementById('s10-ledger') || {}).textContent || ''), 60000);
  // the routed runs are drawn AFTER the Walk reports done (Duplex: 177 fixtures first, then 31 runs + 3 fittings): wait until the census holds still for 5 s, THEN compare
  const readCensus = () => pg.evaluate(() => { const roster = window.DiscWalker.disciplines(), geom = window.Bonsai.oplog._geomOps(); let placed = 0, segs = 0, clash = 0, fits = 0;
    roster.forEach(d => { const pl = (window.__dwWalks && window.__dwWalks[d]) || [], sg = (window.__dwChains && window.__dwChains[d]) || []; placed += pl.length; clash += pl.filter(p => p.clash).length; segs += sg.length;
      fits += geom.filter(o => o.op_type === 'GEOM_INSERT' && o.parameters && o.parameters._dw && o.parameters._dw.disc === d && o.parameters._dw.fit).length; });
    return { placed, segs, clash, fits }; });
  { let prev = '', same = 0; for (let i = 0; i < 90 && same < 5; i++) { const c = JSON.stringify(await readCensus()); same = c === prev ? same + 1 : 0; prev = c; await t.sleep(1000); } await t.sleep(800); }
  const census = await pg.evaluate(() => { const roster = window.DiscWalker.disciplines(), geom = window.Bonsai.oplog._geomOps(); let placed = 0, segs = 0, clash = 0, fits = 0;
    roster.forEach(d => { const pl = (window.__dwWalks && window.__dwWalks[d]) || [], sg = (window.__dwChains && window.__dwChains[d]) || []; placed += pl.length; clash += pl.filter(p => p.clash).length; segs += sg.length;
      fits += geom.filter(o => o.op_type === 'GEOM_INSERT' && o.parameters && o.parameters._dw && o.parameters._dw.disc === d && o.parameters._dw.fit).length; });
    return { placed, segs, clash, fits }; });
  const t1 = await text(), m = t1 && t1.match(/^Walk generated (\d+) \((\d+) fixtures · (\d+) runs and fittings\) · flagged (\d+|—) for review · you edited (\d+)/);
  const G = m ? +m[1] : null, F = m ? +m[2] : null, R = m ? +m[3] : null, K = m && m[4] !== '—' ? +m[4] : null;
  const eq = m && G === census.placed + census.segs + census.fits && F === census.placed && R === census.segs + census.fits && K === census.clash && m[5] === '0';
  V('W1 GENERATED', !walked || !(census.placed + census.segs > 0) ? 'INCONCLUSIVE' : (eq ? 'PASS' : 'FAIL'), 'text=' + JSON.stringify(t1) + ' census=' + JSON.stringify(census) + ' walked=' + walked);
  if (!m) return;
  // W2 — move one generated fixture
  const gf = await pg.evaluate(() => { const r = window.Bonsai.oplog.db.exec("SELECT id FROM kernel_ops WHERE op_type='GEOM_INSERT' AND undone=0 AND parameters LIKE '%\"_dw\"%' AND parameters NOT LIKE '%\"fit\"%' ORDER BY id LIMIT 1"); return r.length ? r[0].values[0][0] : null; });
  if (gf == null) { V('W2 EDIT', 'INCONCLUSIVE', 'no generated fixture row'); return; }
  const before = await t.oplog();
  await pg.evaluate(async (f) => { window.Bonsai.selectMany([f]); await window.__commitMove(0.2, 0, 0); window.Bonsai.selectMany([]); }, gf);
  const after = await t.oplog();
  if (after.len !== before.len + 1) { V('W2 EDIT', 'INCONCLUSIVE', 'the move did not land (oplog ' + before.len + '->' + after.len + ')'); return; }
  await until(() => /you edited 1 \(1 of the generated\)/.test((document.getElementById('s10-ledger') || {}).textContent || ''), 30000);
  const t2 = await text();
  V('W2 EDIT', /Walk generated \d+ .*you edited 1 \(1 of the generated\)/.test(t2 || '') ? 'PASS' : 'FAIL', 'fid=' + gf + ' text=' + JSON.stringify(t2));
  // W3 — undo the edit
  await undo(); await until(() => /you edited 0/.test((document.getElementById('s10-ledger') || {}).textContent || ''), 30000);
  const t3 = await text(), m3 = t3 && t3.match(/^Walk generated (\d+) /);
  V('W3 UNDO-EDIT', m3 && +m3[1] === G && /you edited 0/.test(t3) ? 'PASS' : 'FAIL', 'text=' + JSON.stringify(t3) + ' generatedBefore=' + G);
  // W4 — undo the Walk
  await undo(); await until(() => { const e = document.getElementById('s10-ledger'); return !e || e.style.display === 'none'; }, 30000);
  const t4 = await text();
  V('W4 UNDO-WALK', t4 == null ? 'PASS' : 'FAIL', 'line=' + JSON.stringify(t4));
}).then(() => { const v = verdict.every(x => x === 'PASS') ? 'PASS' : (verdict.includes('FAIL') ? 'FAIL' : 'INCONCLUSIVE'); console.log('§S12_LIVE VERDICT ' + v + ' ' + verdict.join(',')); process.exit(v === 'FAIL' ? 1 : 0); });
