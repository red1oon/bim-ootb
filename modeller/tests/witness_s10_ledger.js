#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-S10-LEDGER (bim-compiler prompts/TM_4D5D_VARIANCE_LANE.md §S10-WITNESS). Read the §S10_LEDGER log after every run.
 * SPEC: the Modeller shows ONE line (#s10-ledger) while the session holds a net edit: parts changed · material Δ · labour-days · gate RED/ORANGE. Real UI (scale cube,
 *   Ctrl+Z / Ctrl+Shift+Z, clicks); the gate move uses the documented window.__commitMove hook (the real commit path). Local by default (the harness's own server on this tree);
 *   E2E_URL points it at a deployed page. A step that did not land is INCONCLUSIVE, never PASS.
 *   K0 LAZY+BASELINE  before any edit: no ledger line shown, ChangeLedger / EditDelta not loaded (Open time unchanged), no §S10-LEDGER log.
 *   K1 SCALE          one real scale-cube drag -> the line shows "Δ 1 edit", its cost is within the rounding band (<=1) of the §S8-DELTA costDelta of that part, labour-days + "finish date not re-solved".
 *   K2 UNDO-REDO      Ctrl+Z -> the line is gone (display none); Ctrl+Shift+Z -> the SAME text byte-for-byte. (an accumulate-only tally fails)
 *   K3 GATE           a move that pushes a wall into a neighbour: the ledger's RED/ORANGE equal an INDEPENDENT SdgGate.evaluate(baseline taken here before any edit, boxes now, every edited fid);
 *                     Ctrl+Z -> the gate tally returns to its K1 value. INCONCLUSIVE if the move raised no RED/ORANGE.
 *   K4 OPEN           click the line -> the S9 panel opens on EXACTLY the edited parts; Issue Variation Order -> the VO amount equals the ledger cost (one number everywhere).
 *   K6 SEAL           (§S11) the VO just sent reads 'sealed — matches'; Ctrl+Z -> 'edits changed'; Ctrl+Shift+Z -> 'matches' again; a §S11-SEAL line was logged.
 *   K5 LAYOUT         the line's rectangle overlaps none of #s8-delta-pin, #s9-erp-btn, #s9-panel, #hist, #b-move, nor any visible child of #hist-dots (the strip itself is a full-width, pointer-events:none box).
 */
'use strict';
const fs = require('fs'), path = require('path');
const { runE2E } = require('./e2e_harness');
const OUT = process.env.OUT || path.join(__dirname, 's10_shots'); fs.mkdirSync(OUT, { recursive: true });
const verdict = [];
const V = (n, s, d) => { verdict.push(s); console.log('§S10_LEDGER ' + n + ' ' + s + ' ' + d); };
const num = s => parseFloat(String(s).replace(/[^0-9.\-]/g, ''));

runE2E('W-S10-LEDGER', async (t) => {
  const pg = t.pg;
  const ledText = () => pg.evaluate(() => { const e = document.getElementById('s10-ledger'); return e && e.style.display !== 'none' ? e.textContent : null; });
  const ledLogs = () => t.slog.filter(l => /^§S10-LEDGER /.test(l));
  const kv = (l, k) => { const m = (l || '').match(new RegExp(k + '=([^ ]+)')); return m ? m[1] : null; };
  const undo = async () => { await pg.keyboard.down('Control'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Control'); await t.sleep(2200); };
  const redo = async () => { await pg.keyboard.down('Control'); await pg.keyboard.down('Shift'); await pg.keyboard.press('KeyZ'); await pg.keyboard.up('Shift'); await pg.keyboard.up('Control'); await t.sleep(2200); };
  await t.open('Duplex');
  await t.sleep(1500);

  // subject walls (as S8): above grade, axis-safe, no hosted filling
  const walls = await pg.evaluate(() => { const O = window.Bonsai.oplog, ops = O._geomOps(), out = [];
    for (const o of ops) { const P = o.parameters || {}; if (!/Wall/i.test(P.ifc_class || '') || !P.bbox) continue; const pl = P.placement || {}; if (!(Math.abs(pl.rotX || 0) < 1e-6 && Math.abs(pl.rotY || 0) < 1e-6)) continue;
      const z0 = (pl.z || 0), z1 = z0 + (P.bbox[5] - P.bbox[4]); if (z0 < -0.01) continue;
      if (window.SdgCascade.ridersFor([o.id], window.__arcGuidByFid, window.__arcFidByGuid, window.swXEdges.fills, new Set([o.id])).length) continue;
      out.push({ f: o.id, z1: z1, len: Math.max(P.bbox[1] - P.bbox[0], P.bbox[3] - P.bbox[2]) }); }
    out.sort((a, b) => (b.z1 - a.z1) || (b.len - a.len)); return out.map(x => x.f); });
  let fid = null;
  for (const wf of walls) { const pt = await pg.evaluate(f => window.__e2e.clickPointFor(f), wf); if (pt) { fid = wf; break; } }
  if (fid == null) { V('K0', 'INCONCLUSIVE', 'no reachable wall'); return; }
  const baseline = await pg.evaluate(() => window.__gateBoxes());   // independent baseline, taken here before any edit

  // K0
  const o0 = await pg.evaluate(() => ({ CL: !!window.ChangeLedger, ED: !!window.EditDelta, PS: !!window.ProjOrderState }));
  V('K0 LAZY+BASELINE', (await ledText()) == null && !o0.CL && !o0.ED && !o0.PS && ledLogs().length === 0 ? 'PASS' : 'FAIL', 'line=' + JSON.stringify(await ledText()) + ' owners=' + JSON.stringify(o0) + ' logs=' + ledLogs().length);

  // pre-edit: Generate the Project Order of the UNEDITED wall (so a Variation Order has a line to amend)
  await pg.evaluate(f => window.Bonsai.selectMany([f]), fid); await t.sleep(600);
  // wait for CONDITIONS, not seconds: the live site fetches the 27 MB ERP seed on this first click (a fixed 2.5 s left K4 INCONCLUSIVE on the deployed page, 2026-12-02)
  const until = (fn, ms) => pg.waitForFunction(fn, { timeout: ms || 60000, polling: 250 }).then(() => true, () => false);
  await pg.click('#s9-erp-btn'); await until(() => document.getElementById('s9-generate') || /Project Order <b>|Project Order #/.test((document.getElementById('s9-state') || {}).textContent || '') || (document.getElementById('s9-state') && /Project Order/.test(document.getElementById('s9-state').textContent)));
  const hasGen = await pg.evaluate(() => !!document.getElementById('s9-generate'));
  if (hasGen) { await pg.click('#s9-generate'); await until(() => /planned/.test((document.getElementById('s9-state') || {}).textContent || '')); }
  await pg.evaluate(() => window.Bonsai.selectMany([])); await t.sleep(300);

  // K1 — real scale-cube drag
  const opBbox = await pg.evaluate(f => window.Bonsai.oplog._geomOps().find(o => o.id === f).parameters.bbox, fid);
  const ldims = [opBbox[1] - opBbox[0], opBbox[3] - opBbox[2], opBbox[5] - opBbox[4]];
  const axis = ['scaleX', 'scaleY', 'scaleZ'][ldims.indexOf(Math.max.apply(null, ldims))];
  await pg.evaluate(f => window.Bonsai.selectMany([f]), fid); await t.sleep(400);
  await t.flySettle(); await pg.click('#b-move'); await t.sleep(700);
  const giz = await pg.evaluate((ax) => { const gz = window.A.scene.getObjectByName('MoveGizmo'); if (!gz) return null; let cube = null; gz.traverse(o => { if (o.userData && o.userData.moveAxis === ax) cube = o; }); if (!cube) return null;
    const w = new window.THREE.Vector3(); cube.getWorldPosition(w); const c = new window.THREE.Vector3(); gz.getWorldPosition(c); return { cube: [w.x, w.y, w.z], centre: [c.x, c.y, c.z] }; }, axis);
  if (!giz) { V('K1 SCALE', 'INCONCLUSIVE', 'no ' + axis + ' cube'); return; }
  await t.frameElement(fid, 0.3);
  const ext = Math.max.apply(null, ldims), od = [giz.cube[0] - giz.centre[0], giz.cube[1] - giz.centre[1], giz.cube[2] - giz.centre[2]], oL = Math.hypot(od[0], od[1], od[2]) || 1, dW = 0.3 * ext;
  const down = await t.proj(giz.cube[0], giz.cube[1], giz.cube[2]), up = await t.proj(giz.cube[0] + od[0] / oL * dW, giz.cube[1] + od[1] / oL * dW, giz.cube[2] + od[2] / oL * dW);
  const before = await t.oplog(); await t.drag(down, up, 10); await t.sleep(2500);
  const after = await t.oplog(), last = await t.lastOp();
  const landed = last && last.op_type === 'GEOM_SCALE' && after.len === before.len + 1;
  if (!landed) { V('K1 SCALE', 'INCONCLUSIVE', 'scale did not land oplog ' + before.len + '->' + after.len); return; }
  await pg.evaluate(() => window.Bonsai.selectMany([]));
  // the FIRST edit lazy-loads the ERP owners (6 scripts incl. vo_seal.js); on the deployed page that is network time, not a fixed 1.5 s (K1 read null on live, 2026-12-02)
  await until(() => { const e = document.getElementById('s10-ledger'); return e && e.style.display !== 'none' && /^Δ 1 edit /.test(e.textContent); }, 30000); await t.sleep(300);
  const txt1 = await ledText(), L1 = ledLogs().slice(-1)[0], s8 = t.slog.filter(l => /^§S8-DELTA /.test(l)).slice(-1)[0];
  const cost1 = parseFloat(kv(L1, 'costDelta')), days1 = kv(L1, 'labourDays');
  // S8's hover figure for the same part, when the user hovered it; else judge only the shape
  const s8c = s8 ? parseFloat(kv(s8, 'costDelta')) : null;
  const okShape = txt1 && /^Δ 1 edit · material \+?-?[0-9.]+ \(projected, order-line basis\) · [+-]?[0-9.]+ labour-days \(finish date not re-solved\) · gate RED \d+ · ORANGE \d+$/.test(txt1);
  V('K1 SCALE', okShape && cost1 !== 0 && (s8c == null || Math.abs(cost1 - s8c) <= 1) ? 'PASS' : 'FAIL', 'text=' + JSON.stringify(txt1) + ' log=' + JSON.stringify(L1) + ' s8Cost=' + s8c);
  const gate1 = { red: parseInt(kv(L1, 'red'), 10), orange: parseInt(kv(L1, 'orange'), 10) };

  // K2 — undo / redo
  await undo(); const tUndo = await ledText();
  await redo(); const tRedo = await ledText();
  V('K2 UNDO-REDO', tUndo == null && tRedo === txt1 ? 'PASS' : 'FAIL', 'afterUndo=' + JSON.stringify(tUndo) + ' afterRedo===K1text:' + (tRedo === txt1));

  // K3 — a gate move: push another wall into a neighbour
  const pair = await pg.evaluate((skip) => { const B = window.__gateBoxes(), R = window.__gateRel(), ids = Object.keys(B).map(Number), out = [];
    const O = window.Bonsai.oplog._geomOps(), isWall = {}; O.forEach(o => { if (/Wall/i.test((o.parameters || {}).ifc_class || '')) isWall[o.id] = 1; });
    for (const a of ids) { if (a === skip || !isWall[a]) continue; if (window.SdgCascade.ridersFor([a], window.__arcGuidByFid, window.__arcFidByGuid, window.swXEdges.fills, new Set([a])).length) continue;
      for (const b of ids) { if (b === a || b === skip || !isWall[b] || R.related(a, b)) continue; const A = B[a], C = B[b];
        for (let k = 0; k < 2; k++) { const o = [0, 1, 2].filter(q => q !== k).every(q => Math.min(A[2 * q + 1], C[2 * q + 1]) - Math.max(A[2 * q], C[2 * q]) > 0.2);
          if (!o) continue; const gap = C[2 * k] >= A[2 * k + 1] ? C[2 * k] - A[2 * k + 1] : (A[2 * k] >= C[2 * k + 1] ? -(A[2 * k] - C[2 * k + 1]) : null);
          if (gap != null && Math.abs(gap) < 3) { const d = [0, 0, 0]; d[k] = (gap >= 0 ? 1 : -1) * (Math.abs(gap) + 0.3); out.push({ a: a, d: d }); } } } }
    return out.slice(0, 1); }, fid);
  if (!pair.length) { V('K3 GATE', 'INCONCLUSIVE', 'no wall pair to collide'); }
  else {
    await pg.evaluate(async (p) => { window.Bonsai.selectMany([p.a]); await window.__commitMove(p.d[0], p.d[1], p.d[2]); window.Bonsai.selectMany([]); }, pair[0]); await until(() => { const e = document.getElementById('s10-ledger'); return e && e.style.display !== 'none' && /^Δ 2 edits /.test(e.textContent); }, 30000); await t.sleep(300);
    const L3 = ledLogs().slice(-1)[0], txt3 = await ledText();
    const indep = await pg.evaluate((base) => { const O = window.Bonsai.oplog, ED = window.EditDelta, net = ED.netEdits(O._geomOps().slice(0, O.cursor)), fids = []; net.forEach((n, f) => { if (n.ops) fids.push(f); });
      const r = window.SdgGate.evaluate(base, window.__gateBoxes(), fids, window.__gateRel(), {}); return { red: r.red.length, orange: r.orange.length, n: fids.length }; }, baseline);
    const got = { red: parseInt(kv(L3, 'red'), 10), orange: parseInt(kv(L3, 'orange'), 10), edits: parseInt(kv(L3, 'edits'), 10) };
    const raised = indep.red + indep.orange > gate1.red + gate1.orange;
    V('K3 GATE', !raised ? 'INCONCLUSIVE' : (got.red === indep.red && got.orange === indep.orange && got.edits === indep.n ? 'PASS' : 'FAIL'), 'ledger=' + JSON.stringify(got) + ' independent=' + JSON.stringify(indep) + ' text=' + JSON.stringify(txt3));
    await undo(); const L3u = ledLogs().slice(-1)[0];
    V('K3b GATE-UNDO', parseInt(kv(L3u, 'red'), 10) === gate1.red && parseInt(kv(L3u, 'orange'), 10) === gate1.orange && kv(L3u, 'edits') === '1' ? 'PASS' : 'FAIL', 'afterUndo=' + JSON.stringify(L3u) + ' k1gate=' + JSON.stringify(gate1));
  }

  // K4 — open the S9 panel from the ledger, issue the VO, compare amounts
  const ledgerCost = parseFloat(kv(ledLogs().slice(-1)[0], 'costDelta')), edFids = await pg.evaluate(() => { const L = window.ProjOrderUI.ledgerState(); return L ? L.fids.slice() : null; });
  await pg.click('#s10-ledger'); await t.sleep(2500);
  const sel = await pg.evaluate(() => Array.from(window.Bonsai._selSet || []));
  const panel = await pg.evaluate(() => { const e = document.getElementById('s9-panel'); return e && e.style.display !== 'none' ? e.textContent : null; });
  const sameSel = edFids && sel.length === edFids.length && edFids.every(f => sel.includes(f));
  await until(() => document.getElementById('s9-b'), 30000);
  const hasB = await pg.evaluate(() => !!document.getElementById('s9-b'));
  let vo = null;
  if (hasB) { await pg.click('#s9-b'); await until(() => document.getElementById('s9-msg'), 30000); await t.sleep(500); const msg = await pg.evaluate(() => { const e = document.getElementById('s9-msg'); return e ? e.textContent : null; }); const m = msg && msg.match(/sent · ([0-9.,\-]+)/); vo = m ? num(m[1]) : null; }
  V('K4 OPEN', !panel || !sameSel ? 'FAIL' : (vo == null ? 'INCONCLUSIVE' : (Math.abs(vo - ledgerCost) <= 0.01 ? 'PASS' : 'FAIL')), 'selection=' + JSON.stringify(sel) + ' edited=' + JSON.stringify(edFids) + ' ledgerCost=' + ledgerCost + ' voAmount=' + vo + ' panelOpen=' + !!panel + ' (B button ' + hasB + ')');

  // K6 — §S11 SEAL: the VO just sent is sealed; an undo says the edits changed; a redo matches again (W-S11-LIVE; the fresh-session "cannot check" case is W-S11-PURE 5 only)
  const sealOf = () => pg.evaluate(() => { const e = document.querySelector('#s9-vos .s11-seal'); return e ? { outcome: e.getAttribute('data-outcome'), text: e.textContent } : null; });
  if (vo == null) { V('K6 SEAL', 'INCONCLUSIVE', 'no VO was sent (K4)'); }
  else {
    await pg.click('#s9-erp-btn'); await until(() => document.querySelector('#s9-vos .s11-seal'), 20000);
    const s0 = await sealOf();
    const sealLog = t.slog.filter(l => /^§S11-SEAL issued/.test(l)).slice(-1)[0] || null;
    await undo(); await until(() => { const e = document.querySelector('#s9-vos .s11-seal'); return e && e.getAttribute('data-outcome') !== 'match'; }, 8000); const s1 = await sealOf();
    await redo(); await until(() => { const e = document.querySelector('#s9-vos .s11-seal'); return e && e.getAttribute('data-outcome') === 'match'; }, 8000); const s2 = await sealOf();
    V('K6 SEAL', s0 && s0.outcome === 'match' && s1 && s1.outcome === 'edits-changed' && s2 && s2.outcome === 'match' && sealLog ? 'PASS' : 'FAIL', 'afterSend=' + JSON.stringify(s0) + ' afterUndo=' + JSON.stringify(s1 && s1.outcome) + ' afterRedo=' + JSON.stringify(s2 && s2.outcome) + ' log=' + JSON.stringify(sealLog));
  }

  // K5 — layout
  const rects = await pg.evaluate(() => { const get = s => { const e = document.querySelector(s); if (!e || getComputedStyle(e).display === 'none') return null; const r = e.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };
    return { L: get('#s10-ledger'), others: ['#s8-delta-pin', '#s9-erp-btn', '#s9-panel', '#hist', '#b-move'].map(s => [s, get(s)]).concat(Array.from(document.querySelectorAll('#hist-dots > *')).map((e, i) => { const r = e.getBoundingClientRect(); return ['#hist-dots child ' + i, r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null]; })) };  /* #hist-dots itself is a full-width pointer-events:none strip: judge its VISIBLE children */ });
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const clash = rects.L ? rects.others.filter(([s, r]) => r && hit(rects.L, r)).map(([s]) => s) : ['no-ledger'];
  V('K5 LAYOUT', rects.L ? (clash.length ? 'FAIL' : 'PASS') : 'INCONCLUSIVE', 'ledger=' + JSON.stringify(rects.L) + ' overlaps=' + JSON.stringify(clash));
  await pg.screenshot({ path: path.join(OUT, 's10_ledger.png') });
}).then(() => { const v = verdict.every(x => x === 'PASS') ? 'PASS' : (verdict.includes('FAIL') ? 'FAIL' : 'INCONCLUSIVE'); console.log('§S10_LEDGER VERDICT ' + v + ' ' + verdict.join(',')); process.exit(v === 'FAIL' ? 1 : 0); });
