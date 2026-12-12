#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-LINK-RIDE (L1 parity, L2 old log, L3 undo/redo): a host move writes ONE row and its fillings ride on screen.
 * Spec: prompts/SPEC_INCREMENTAL_FOLD.md §5.4 (derived ride) + §5.5 L1/L2/L3. Read the log after every run.
 * ISSUES:
 *   L1 "a derived ride may land doors where rider rows did not": every Duplex host that carries fillings is moved by a real
 *      Move-tool arrow nudge (commitMove, the gizmo's keyboard twin); every element's box must equal main's rider-row result
 *      (≤1e-6 m, vertex count equal), and the rows written per host move are counted from the log: main 1+k, derived 1.
 *   L2 "old logs double-move": a log RECORDED ON MAIN (rider rows, no ride flag) imported into this build folds to main's scene.
 *      RED control: LINK_RIDE_RED=1 sets window.__rideGateIgnore (every host GEOM_MOVE rides, flag or not) before the import → L2 MUST fail.
 *   L3 "one undo must take the children back": per host, ONE Ctrl+Z restores every element (≤1e-6 m); on the first host also
 *      Ctrl+Y re-applies the post-move scene and a second Ctrl+Z restores it again.
 * MODES: RECORD=<file> writes this build's per-host results + the final op-log bytes (run on main = the baseline, RED-first: its
 *   R-rows claim FAILS there, 1+k rows). BASELINE=<file> compares against that record (L1 parity) and imports its bytes (L2).
 * Run: RECORD=main.json node …  (on a main worktree);  BASELINE=main.json node …  (this build)
 *   ⚠ Since #3948 merged, main IS the links build: RECORD there gives riderRows=0 and L2 judges nothing. Record the OLD shape on
 *   4fb1dd43^ (#3948's parent) with THIS file copied in (it did not exist there); its own L1-rows red is expected (1+k rows). 2026-12-12.
 */
'use strict';
const fs = require('fs');
const { runE2E } = require('./e2e_harness');
const RECORD = process.env.RECORD || null, BASELINE = process.env.BASELINE || null, RED = !!process.env.LINK_RIDE_RED;
const ONLY = process.env.HOSTS ? process.env.HOSTS.split(',').map(Number) : null;

runE2E('W-LINK-RIDE', async (t) => {
  const pg = t.pg;
  await t.open('Duplex');
  { let last = -1, stable = 0; for (let i = 0; i < 300 && stable < 4; i++) { const n = await pg.evaluate(() => (window.Bonsai && window.Bonsai.group && window.Bonsai.group()) ? window.Bonsai.group().children.filter(o => o.isMesh).length : -1); if (n > 0 && n === last) stable++; else stable = 0; last = n; await t.sleep(1000); } }
  await pg.waitForFunction(() => !!(window.__arcFidByGuid && window.swXEdges && Array.isArray(window.swXEdges.fills) && window.SdgCascade), { timeout: 60000 }).catch(() => {});
  const info = await pg.evaluate(() => {
    const B = window.Bonsai;
    window.__snap = () => {
      const out = {};
      for (const m of B.group().children) {
        if (!m.isMesh || m.userData.featureId == null) continue;
        const p = m.geometry.attributes.position, u = new Uint32Array(p.array.buffer, p.array.byteOffset, p.array.length);
        let h = 0x811c9dc5; for (let i = 0; i < u.length; i++) { h ^= u[i]; h = Math.imul(h, 0x01000193) >>> 0; }
        const b = new window.THREE.Box3().setFromObject(m);
        out[m.userData.featureId] = { n: p.count, h, b: [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z], v: m.visible ? 1 : 0 };
      }
      return out;
    };
    const fills = window.swXEdges.fills, gbf = window.__arcGuidByFid, fbg = window.__arcFidByGuid;
    const hs = Array.from(new Set(fills.map(e => fbg[e.host_guid]).filter(h => h != null))).sort((a, b) => a - b);
    const hosts = hs.map(h => ({ h, riders: window.SdgCascade.ridersFor([h], gbf, fbg, fills, new Set([h])) })).filter(x => x.riders.length);
    return { hosts, ops: B.oplog.length, derivedBuild: !!(B.relations && B.relations.planRides), step: (document.getElementById('dim-move') || {}).value || null };
  });
  const hosts = ONLY ? info.hosts.filter(x => ONLY.includes(x.h)) : info.hosts;
  const openings = hosts.reduce((s, x) => s + x.riders.length, 0);
  console.log('§W-LINK-RIDE mode=' + (RECORD ? 'RECORD' : BASELINE ? 'BASELINE' : 'self') + ' build=' + (info.derivedBuild ? 'links' : 'main') + ' ops=' + info.ops + ' hosts=' + hosts.length + ' fillings=' + openings + ' step=' + info.step + (RED ? ' RED-CONTROL(__rideGateIgnore before L2 import)' : ''));
  if (!hosts.length) { console.log('  ⚠ INCONCLUSIVE: no host carries a filling — nothing judged'); t.assert('L0 VOLUME', false, 'INCONCLUSIVE'); return; }

  const blur = () => pg.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
  const key = async (k, ctrl) => { await blur(); if (ctrl) await pg.keyboard.down('Control'); await pg.keyboard.press(k); if (ctrl) await pg.keyboard.up('Control'); };
  const snap = () => pg.evaluate(() => window.__snap());
  const near = (a, b) => !!a && !!b && a.n === b.n && a.v === b.v && a.b.every((x, i) => Math.abs(x - b.b[i]) <= 1e-6);
  const diffFids = (A, B) => { const ks = new Set(Object.keys(A).concat(Object.keys(B))), out = []; for (const k of ks) if (!near(A[k], B[k])) out.push(k); return out; };
  // wait until the scene satisfies want(snapshot) and two reads 250 ms apart agree (the fold landed and settled)
  const settle = async (want, ms) => { const t0 = Date.now(); let s = await snap(); while (Date.now() - t0 < (ms || 30000)) { if (want(s)) { await t.sleep(250); const s2 = await snap(); if (diffFids(s, s2).length === 0) return s2; s = s2; continue; } await t.sleep(300); s = await snap(); } return s; };
  const newRows = (n) => pg.evaluate(n => window.Bonsai.oplog._geomOps().slice(n).map(o => ({ id: o.id, op_type: o.op_type, p: o.parameters.parent, induced: o.parameters.induced || null, ride: o.parameters.ride || null, dx: o.parameters.dx })), n);

  await pg.evaluate(h => window.Bonsai.select(h), hosts[0].h);
  await pg.click('#b-move'); await t.sleep(600);
  const base = BASELINE ? JSON.parse(fs.readFileSync(BASELINE, 'utf8')) : null;
  const rec = { build: info.derivedBuild ? 'links' : 'main', hosts: {}, final: null, bytes: null };
  let l1bad = 0, l1n = 0, l3bad = 0, rowsBad = 0, rowsMain = 0, rowsHere = 0, judged = 0;
  for (let i = 0; i < hosts.length; i++) {
    const { h, riders } = hosts[i];
    await pg.evaluate(h => window.Bonsai.select(h), h); await t.sleep(150);
    const pre = await snap(), len0 = (await t.oplog()).len;
    await key('ArrowRight');
    const post = await settle(s => !near(s[h], pre[h]));
    const rows = await newRows(len0), changed = diffFids(pre, post).map(Number).sort((a, b) => a - b);
    const want = [h].concat(riders).sort((a, b) => a - b);
    rowsHere += rows.length; rowsMain += 1 + riders.length;
    const derived = rows.length === 1 && rows[0].ride === 'derived';
    rec.hosts[h] = { rows: rows.length, changed, post: Object.fromEntries(changed.map(f => [f, post[f]])) };
    let cmp = 'no-baseline';
    if (base && base.hosts[h]) {
      const B0 = base.hosts[h]; l1n++;
      const same = JSON.stringify(B0.changed) === JSON.stringify(changed) && changed.every(f => near(B0.post[f], post[f]));
      if (!same) l1bad++;
      cmp = same ? 'equal-main' : 'DIFFERS main changed=' + JSON.stringify(B0.changed);
    }
    if (!derived) rowsBad++;
    judged++;
    // L3: ONE Ctrl+Z restores every element
    await key('KeyZ', true);
    const und = await settle(s => near(s[h], pre[h]));
    const left = diffFids(pre, und);
    if (left.length) l3bad++;
    console.log('§W-LINK-RIDE host=' + h + ' riders=' + JSON.stringify(riders) + ' rows=' + rows.length + ' ' + JSON.stringify(rows.map(r => r.op_type + '#' + r.id + '(p' + r.p + (r.induced ? ' ' + r.induced : '') + (r.ride ? ' ride=' + r.ride : '') + ')')) +
      ' changed=' + JSON.stringify(changed) + (JSON.stringify(changed) === JSON.stringify(want) ? ' (=host+riders)' : ' (want ' + JSON.stringify(want) + ')') + ' l1=' + cmp + ' undoLeft=' + left.length);
    if (i === 0) {
      await key('KeyY', true);
      const red = await settle(s => near(s[h], post[h])), rl = diffFids(post, red);
      await key('KeyZ', true);
      const und2 = await settle(s => near(s[h], pre[h])), ul = diffFids(pre, und2);
      t.assert('L3b REDO + UNDO-AGAIN (host ' + h + ': Ctrl+Y re-applies host + ' + riders.length + ' riders, Ctrl+Z restores, ≤1e-6 m)', rl.length === 0 && ul.length === 0, 'redoDiff=' + rl.length + ' undoDiff=' + ul.length);
    }
  }
  t.assert('L3 UNDO (one Ctrl+Z restores every element, every host)', l3bad === 0 && judged > 0, l3bad + ' of ' + judged + ' hosts left elements moved');
  t.assert('L1-rows ONE ROW per host move (ride=derived, no rider rows; main writes 1+k)', rowsBad === 0 && rowsHere === judged, 'rows written=' + rowsHere + ' over ' + judged + ' host moves (1+k would be ' + rowsMain + '); not-derived=' + rowsBad);
  if (base) t.assert('L1 PARITY (every host move: the same elements moved to the same boxes as main\'s rider rows, ≤1e-6 m)', l1n > 0 && l1bad === 0, l1bad + ' of ' + l1n + ' host moves differ');
  else console.log('  ⚠ L1 PARITY INCONCLUSIVE: no BASELINE given (this run only records)');

  // record phase: every host nudged once, kept (an op log WITH the host moves active), its final scene + bytes
  const lenR = (await t.oplog()).len;
  for (const { h } of hosts) { await pg.evaluate(h => window.Bonsai.select(h), h); await t.sleep(120); const pre = await snap(); await key('ArrowRight'); await settle(s => !near(s[h], pre[h])); }
  rec.final = await snap();
  rec.rowsRecorded = (await t.oplog()).len - lenR;
  rec.bytes = await pg.evaluate(() => { const u = window.Bonsai.oplog.db.export(); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); });
  console.log('§W-LINK-RIDE record rows=' + rec.rowsRecorded + ' fids=' + Object.keys(rec.final).length + ' bytes=' + rec.bytes.length);
  if (base) {
    const fin = diffFids(base.final, rec.final);
    t.assert('L1-final the scene after every host moved once == main\'s', fin.length === 0, fin.length + ' fids differ' + (fin.length ? ' e.g. ' + fin.slice(0, 5) : ''));
    // L2: main's log (rider rows) imported here folds to main's scene
    const r2 = await pg.evaluate(async (b64, red) => {
      const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      if (red) window.__rideGateIgnore = true;
      await window.Bonsai.oplog.importBytes(u);
      const ops = window.Bonsai.oplog._geomOps();
      return { ops: ops.length, riderRows: ops.filter(o => o.parameters.induced === 'hosted-by').length, derivedRows: ops.filter(o => o.parameters.ride === 'derived').length };
    }, base.bytes, RED);
    const imp = await settle(s => Object.keys(s).length > 0);
    const d2 = diffFids(base.final, imp);
    console.log('§W-LINK-RIDE L2 imported main log ops=' + r2.ops + ' riderRows=' + r2.riderRows + ' derivedRows=' + r2.derivedRows + ' differ=' + d2.length + (d2.length ? ' e.g. ' + JSON.stringify(d2.slice(0, 6)) : ''));
    t.assert('L2 OLD LOG (main\'s rider-row log folds here to main\'s scene, no double move)', r2.riderRows > 0 && d2.length === 0, d2.length + ' of ' + Object.keys(imp).length + ' fids differ; riderRows=' + r2.riderRows);
  } else console.log('  ⚠ L2 INCONCLUSIVE: no BASELINE (a main-recorded log) to import');
  if (RECORD) { fs.writeFileSync(RECORD, JSON.stringify(rec)); console.log('§W-LINK-RIDE wrote ' + RECORD); }
  t.assert('no page errors', t.errs.length === 0, 'n=' + t.errs.length + (t.errs.length ? ' ' + t.errs[0] : ''));
}, { protocolTimeout: 1800000 });
