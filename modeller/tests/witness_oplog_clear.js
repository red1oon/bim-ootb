#!/usr/bin/env node
/**
 * # ⚠ DO NOT REMOVE — W-OPLOG-CLEAR (prompts/SPEC_DESIGNER_PARITY.md §6b D1). Read the log after every run; an exit code is not evidence.
 * ISSUE: "after Clear the history cannot be read: every reader throws until the next commit" — Part II of the film opens a NEW EMPTY model (Clear)
 * on camera. Real Open of Duplex, the real Clear button, then (each in its own try, a throw = FAIL naming it):
 *   C1 READERS  _allGeom(), _geomOps(), length, cursor, otherRev(), verify(), Bonsai.relations.index(), Bonsai.types.index() (after paramLib),
 *               Bonsai.outliner.refresh() — each returns empty (0 rows / verify ok, len 0) without throwing.
 *   C2 KEYS     Ctrl+Z and Ctrl+Y on the empty model: no page error, still 0 rows.
 *   C3 NEXT     one drawn wall (the Wall tool's rows, commitGesture) lands as row 1, the chain verifies (len 1), Ctrl+Z / Ctrl+Y flip it.
 * RED on main: C1 throws ("Cannot read properties of null (reading 'exec')").
 * usage: flock <browser.lock> timeout 900 node modeller/tests/witness_oplog_clear.js > log 2>&1
 */
'use strict';
const { runE2E } = require('./e2e_harness');

runE2E('W-OPLOG-CLEAR', async (t) => {
  const pg = t.pg;
  await t.open('Duplex');
  { const t1 = Date.now(); let last = -1, same = 0; while (Date.now() - t1 < 180000) { const n = await pg.evaluate(() => window.Bonsai.group().children.filter(o => o.isMesh).length); if (n > 50 && n === last) { if (++same >= 3) break; } else same = 0; last = n; await t.sleep(1000); } }
  await t.foldSettled(0, 120000);
  const before = await pg.evaluate(() => window.Bonsai.oplog._geomOps().length);
  await pg.click('#b-clear'); await t.sleep(1500);
  const R = await pg.evaluate(async () => {
    const O = window.Bonsai.oplog, out = {};
    const tryIt = async (k, f) => { try { const v = await f(); out[k] = { ok: true, v }; } catch (e) { out[k] = { ok: false, err: String(e && e.message || e).slice(0, 120) }; } };
    await tryIt('db', () => O.db ? 'present' : 'null');
    await tryIt('_allGeom', () => O._allGeom().length);
    await tryIt('_geomOps', () => O._geomOps().length);
    await tryIt('length', () => O.length);
    await tryIt('cursor', () => O.cursor);
    await tryIt('otherRev', () => typeof O.otherRev());
    await tryIt('verify', async () => { const r = await O.verify(); return { ok: r && r.ok, len: r && r.len }; });
    await tryIt('relations.index', () => { const r = window.Bonsai.relations.index(); return r ? (r.pairs ? r.pairs.length : 'index') : null; });
    await tryIt('types.index', async () => { await window.Bonsai.paramLib(); const I = window.Bonsai.types.index(); return I.defs.size; });
    await tryIt('outliner.refresh', () => { if (window.Bonsai.outliner && window.Bonsai.outliner.refresh) window.Bonsai.outliner.refresh(); return 'ran'; });
    return out;
  });
  console.log('§OPLOG-CLEAR-W before=' + before + ' readers=' + JSON.stringify(R));
  const empty = { _allGeom: 0, _geomOps: 0, length: 0, cursor: 0 };
  const bad = Object.keys(R).filter(k => !R[k].ok || (k in empty && R[k].v !== empty[k]) || (k === 'verify' && !(R[k].v.ok && R[k].v.len === 0)));
  t.assert('C1 READERS after Clear every reader answers empty without throwing (' + Object.keys(R).length + ' readers)', before > 0 && bad.length === 0, 'rows before=' + before + ' bad=' + bad.map(k => k + ':' + (R[k].err || JSON.stringify(R[k].v))).join(' | '));
  const e0 = t.errs.length;
  for (const k of ['KeyZ', 'KeyY']) { await pg.keyboard.down('Control'); await pg.keyboard.press(k); await pg.keyboard.up('Control'); await t.sleep(800); }
  const n2 = await pg.evaluate(() => { try { return window.Bonsai.oplog._geomOps().length; } catch (e) { return 'throws'; } });
  t.assert('C2 KEYS Ctrl+Z / Ctrl+Y on the empty model: no page error, still 0 rows', t.errs.length === e0 && n2 === 0, 'pageErrors+=' + (t.errs.length - e0) + ' rows=' + n2 + (t.errs.length > e0 ? ' ' + t.errs[t.errs.length - 1] : ''));
  const C3 = await pg.evaluate(async () => {
    const O = window.Bonsai.oplog, WG = await window.Bonsai.wallGeom(), c = WG.chain([[0, 0], [6, 0]], { thickness: 0.2, height: 3 });
    const r = await O.commitGesture(c.rows.map(P => ({ op_type: 'GEOM_WALL', params: P })));
    const v1 = await O.verify(), n1 = O._geomOps().length;
    await O.undo(); const nU = O._geomOps().length; await O.redo(); const nR = O._geomOps().length;
    return { ids: r.ids, verify: { ok: v1.ok, len: v1.len }, n1, nU, nR };
  });
  console.log('§OPLOG-CLEAR-W next ' + JSON.stringify(C3));
  t.assert('C3 NEXT a drawn wall after Clear lands as row 1, the chain verifies (len 1), undo / redo flip it', JSON.stringify(C3.ids) === '[1]' && C3.verify.ok && C3.verify.len === 1 && C3.n1 === 1 && C3.nU === 0 && C3.nR === 1, JSON.stringify(C3));
}, { protocolTimeout: 900000 });
