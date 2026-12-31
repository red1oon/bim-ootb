#!/usr/bin/env node
// PROVES: modeller/modeller.html a PLB walk on a bare building places fixtures and says no run is drawn
/**
 * # ⚠ DO NOT REMOVE — W-FIRST-STEPS-MEP: the "Fill the building with services (MEP walk)" baby steps (docs/ModellerFirstSteps.md §3), proven. Read the log after every run.
 * SPEC: bim-ootb prompts/DISC_WALK_DRAWN_MAINS.md §11. Duplex (bare ARC) -> click the Outliner's PLB ▶ walk -> fixtures, no pipe run (§9: a main only from the file or a drawing), and the
 *   screen says so -> X-ray shows the fixtures -> Ctrl+Z (the whole walk) -> Ctrl+Y. Run vs LIVE (E2E_URL, default the live modeller); each step
 *   prints `§FIRST_STEPS_MEP step=<n> ...` with values read from app state and PASS/FAIL/INCONCLUSIVE.
 *   FALSIFIED by: 0 fixtures after the walk; any run, tube or signed pipe row; a status line that does not say no runs are drawn; a run without §WALK-MAINS;
 *   Ctrl+Z leaving fixtures or not restoring the cursor; Ctrl+Y not restoring the count.
 * The SAME run captures the screenshots (clip regions, dpr 2).
 */
'use strict';
const fs = require('fs'), path = require('path');
const { runE2E } = require('./e2e_harness');
const { watchSite } = require('../../witness_kit/live');
const URL = process.env.S9_LOCAL ? undefined : (process.env.E2E_URL || 'https://red1oon.github.io/bim-ootb/modeller/modeller.html');
const OUT = process.env.OUT || path.join(__dirname, 'first_steps_mep_shots'); fs.mkdirSync(OUT, { recursive: true });
const verdict = [];
const V = (n, name, state, detail) => { verdict.push(state); console.log('§FIRST_STEPS_MEP step=' + n + ' ' + name + ' ' + detail + ' => ' + state); };

const say = watchSite('modeller', URL);   // read the version before the run

runE2E('W-FIRST-STEPS-MEP', async (t) => {
  const pg = t.pg;
  const rectOf = (sel) => pg.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, sel);
  const shotRect = async (label, rects, pad) => {
    await pg.evaluate(() => { if (window.A && window.A.requestRender) window.A.requestRender(); }); await t.sleep(900);   // the renderer is idle-gated: ask for a frame so the shot shows the CURRENT state
    rects = rects.filter(Boolean); const vp = pg.viewport(); pad = pad == null ? 12 : pad;
    const x0 = Math.max(0, Math.min(...rects.map(r => r.x)) - pad), y0 = Math.max(0, Math.min(...rects.map(r => r.y)) - pad), x1 = Math.min(vp.width, Math.max(...rects.map(r => r.x + r.w)) + pad), y1 = Math.min(vp.height, Math.max(...rects.map(r => r.y + r.h)) + pad);
    if (!(x1 - x0 > 20 && y1 - y0 > 20)) { console.log('  §SHOTCLIP ' + label + ' SKIPPED (clip off-screen ' + [x0, y0, x1, y1].map(Math.round) + ')'); return; }
    await pg.screenshot({ path: path.join(OUT, label + '.png'), clip: { x: Math.round(x0), y: Math.round(y0), width: Math.round(x1 - x0), height: Math.round(y1 - y0) } });
    console.log('  §SHOTCLIP ' + label + ' ' + [x0, y0, x1 - x0, y1 - y0].map(Math.round));
  };
  const state = () => pg.evaluate(() => { const O = window.Bonsai.oplog, g = window.Bonsai.group(), root = g.children.find(o => o.userData && o.userData.dwRoot);
    const cnt = (pred) => root ? root.children.filter(pred).reduce((s, m) => s + (m.isInstancedMesh ? m.count : 1), 0) : 0;
    const segs = window.__dwChains.PLB || [];
    const all = O._allGeom ? O._allGeom() : [];
    const MH = window.ModellerHistory, tips = MH && MH.list ? MH.list() : null;
    const glass = g.children.filter(m => m.isMesh && m.material && m.material.transparent && m.material.opacity < 0.2).length, solid = g.children.filter(m => m.isMesh && m.material && m.material.opacity > 0.9).length;
    return { meshes: g.children.filter(m => m.isMesh).length, glass: glass, solid: solid, fixtures: cnt(o => o.userData && o.userData.dwDisc === 'PLB'), tubes: cnt(o => o.userData && o.userData.dwChain === 'PLB'), runs: segs.length, oplog: O.length, cursor: O.cursor, activeRows: all.filter(o => !o.undone).length,
      key: segs.map(s => [s.from, s.to].map(p => p.map(v => v.toFixed(3)).join(',')).join('>')).sort().join('|'), raw: segs.map(s => [s.from, s.to]), label: tips && tips.length ? tips[tips.length - 1].label : null }; });
  const settleWalk = async () => { const okw = await pg.waitForFunction(() => { const root = window.Bonsai.group().children.find(o => o.userData && o.userData.dwRoot), want = ((window.__dwWalks || {}).PLB || []).length;   // the fixtures build up over some seconds (§D64): wait for all of them
    return window.__dwLastDoneDisc === 'PLB' && want > 0 && !!root && root.children.filter(o => o.userData && o.userData.dwDisc === 'PLB').reduce((a, m) => a + (m.isInstancedMesh ? m.count : 1), 0) >= want; }, { timeout: 180000, polling: 300 }).then(() => true).catch(() => false);
    await pg.evaluate(async () => { const MH = window.ModellerHistory; await ((MH && MH.pending && MH.pending()) || Promise.resolve()); await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0)); }); return okw; };
  const key = async (combo) => { await pg.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }); await pg.keyboard.down('Control'); await pg.keyboard.press(combo); await pg.keyboard.up('Control'); };

  // ── 1. Duplex opens as a bare ARC building ──────────────────────────────────────────────────────
  await t.open('Duplex');
  const s0 = await state();
  const meshes = await pg.evaluate(() => window.Bonsai.group().children.filter(o => o.isMesh).length);
  await t.sleep(400);
  await shotRect('mep1-duplex-bare', [{ x: 240, y: 10, w: 850, h: 740 }], 0);
  V(1, 'BARE-ARC', meshes > 0 && s0.fixtures === 0 && s0.runs === 0 ? 'PASS' : (meshes > 0 ? 'FAIL' : 'INCONCLUSIVE'), 'building=' + await pg.evaluate(() => window.__dwName) + ' meshes=' + meshes + ' plumbingFixtures=' + s0.fixtures + ' pipeRuns=' + s0.runs + ' oplog=' + s0.oplog + ' seeThroughMeshes=' + s0.glass + ' solidMeshes=' + s0.solid);

  // ── 2. find the Plumbing (PLB) walk row in the Outliner ────────────────────────────────────────
  await pg.evaluate(() => { const e = document.querySelector('[data-bnode="dw-PLB"]'); if (e) e.scrollIntoView({ block: 'center' }); }); await t.sleep(500);
  const row = await pg.evaluate(() => { const e = document.querySelector('[data-bnode="dw-PLB"]'), w = e && e.querySelector('.bn-walk'); const all = Array.from(document.querySelectorAll('[data-bnode^="dw-"]')).map(x => x.getAttribute('data-bnode') + ':' + (x.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28)); return { present: !!e, glyph: !!w, title: w && w.getAttribute('title'), text: e && (e.textContent || '').trim().replace(/\s+/g, ' '), all: all }; });
  const r1 = await rectOf('[data-bnode="dw-all"]'), r2 = await rectOf('[data-bnode="dw-FP"]');
  await shotRect('mep2-outliner-plb-row', [r1, r2], 8);
  V(2, 'PLB-ROW', row.present && row.glyph ? 'PASS' : 'FAIL', 'rows=' + JSON.stringify(row.all) + ' plbText="' + row.text + '" glyphTitle="' + row.title + '"');

  // ── 3. click ▶ on the PLB row: fixtures land, no pipe run, and the screen says so ───────────────
  await pg.evaluate(() => { window.__stats = []; const s = document.getElementById('stat'); new MutationObserver(() => window.__stats.push(s.textContent)).observe(s, { childList: true, characterData: true, subtree: true }); });
  const m0 = t.slog.length, tw0 = Date.now();
  await pg.click('[data-bnode="dw-PLB"] .bn-walk');
  const ok = await settleWalk(); const walkMs = Date.now() - tw0;
  const s1 = await state();
  const pipeRows = () => pg.evaluate(() => window.Bonsai.oplog._geomOps().filter(o => o.op_type === 'GEOM_SWEEP' && o.parameters && o.parameters._dw && o.parameters._dw.disc === 'PLB').length);
  const n1 = await pipeRows();
  const said = await pg.evaluate(() => window.__stats.filter(x => x.indexOf('PLB — ') === 0).pop() || '');
  const mains = (t.slog.slice(m0).find(l => /§WALK-MAINS disc=PLB /.test(l)) || '').replace(/^.*§WALK-MAINS/, '§WALK-MAINS');
  V(3, 'WALK-PLB', ok && s1.meshes >= s0.meshes && s1.fixtures > 0 && s1.runs === 0 && s1.tubes === 0 && n1 === 0 && said.indexOf('no runs drawn') >= 0 && said.indexOf('no main') >= 0 && !!mains ? 'PASS' : (s1.fixtures === 0 ? 'INCONCLUSIVE' : 'FAIL'),
    'fixtures=' + s1.fixtures + ' pipeRuns=' + s1.runs + ' tubesDrawn=' + s1.tubes + ' signedPipeRows=' + n1 + ' oplog ' + s0.oplog + '->' + s1.oplog + ' historyNode="' + s1.label + '" walkMs=' + walkMs + ' status="' + said + '" log="' + mains + '"');

  // ── 4. X-ray: the fixtures inside the building ─────────────────────────────────────────────────
  const svcRect = () => pg.evaluate(() => { const g = window.Bonsai.group(), root = g.children.find(o => o.userData && o.userData.dwRoot); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    (root ? root.children : []).filter(o => o.userData && o.userData.dwDisc === 'PLB').forEach(m => { const n = m.isInstancedMesh ? m.count : 1; const mat = new window.THREE.Matrix4(); for (let i = 0; i < n; i++) { if (m.isInstancedMesh) m.getMatrixAt(i, mat); else mat.identity(); const v = new window.THREE.Vector3().setFromMatrixPosition(mat).applyMatrix4(m.matrixWorld); const p = window.__e2e.proj(v.x, v.y, v.z); x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } });
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; });
  await t.flySettle(); await pg.click('#b-fit'); await t.sleep(1200);
  const xr0 = await state(); await pg.click('#b-xray'); await t.sleep(2500); const xr1 = await state();   // real click on the X-ray pill
  await shotRect('mep3-walk-done', [await svcRect()], 70);
  V(4, 'XRAY', s1.fixtures > 0 && xr1.glass > xr0.glass && xr1.fixtures === s1.fixtures && xr1.tubes === 0 ? 'PASS' : (s1.fixtures === 0 ? 'INCONCLUSIVE' : 'FAIL'), 'solid ' + xr0.solid + '->' + xr1.solid + ' seeThrough ' + xr0.glass + '->' + xr1.glass + ' fixtures=' + xr1.fixtures + ' tubes=' + xr1.tubes);

  // ── 5. one Ctrl+Z takes the whole walk back ────────────────────────────────────────────────────
  await key('KeyZ'); await t.sleep(2500);
  const s7 = await state();
  await pg.click('#b-fit'); await t.sleep(1200);
  await shotRect('mep4-undo-walk', [{ x: 240, y: 10, w: 850, h: 740 }], 0);
  V(5, 'UNDO-WALK', s1.fixtures > 0 && s7.fixtures === 0 && s7.tubes === 0 && s7.meshes >= s0.meshes && s7.cursor === s0.cursor ? 'PASS' : 'FAIL', 'fixtures ' + s1.fixtures + '->' + s7.fixtures + ' cursor ' + s1.cursor + '->' + s7.cursor + ' (pre-walk cursor ' + s0.cursor + ') activeRows ' + s1.activeRows + '->' + s7.activeRows + ' meshes=' + s7.meshes);

  // ── 6. Ctrl+Y brings the walk back ─────────────────────────────────────────────────────────────
  await key('KeyY'); await t.sleep(4000);
  const s8 = await state();
  await t.flySettle(); await pg.click('#b-fit'); await t.sleep(1800);
  await shotRect('mep5-redo-walk', [await svcRect()], 70);
  V(6, 'REDO-WALK', s1.fixtures > 0 && s8.fixtures === s1.fixtures && s8.runs === 0 && s8.tubes === 0 && (await pipeRows()) === 0 ? 'PASS' : 'FAIL', 'fixtures=' + s8.fixtures + ' (walk gave ' + s1.fixtures + ') runs=' + s8.runs + ' tubes=' + s8.tubes + ' cursor ' + s7.cursor + '->' + s8.cursor + ' activeRows ' + s7.activeRows + '->' + s8.activeRows + ' (after-walk ' + s1.activeRows + ')');
}, { width: 1200, height: 850, dpr: 2, url: URL, noExit: true }).then(async r => {
  const c = s => verdict.filter(v => v === s).length;
  console.log('§FIRST_STEPS_MEP SUMMARY ' + c('PASS') + ' PASS / ' + c('FAIL') + ' FAIL / ' + c('INCONCLUSIVE') + ' INCONCLUSIVE (harness ' + JSON.stringify(r) + ')');
  await say('BETA_M6', { pass: c('PASS'), fail: c('FAIL'), inconclusive: c('INCONCLUSIVE') + r.fail });   // a harness failure (page error, a call that timed out) judged no step: never PASS, not a FAIL of the row
  process.exit(c('FAIL') || r.fail ? 1 : 0);
});
